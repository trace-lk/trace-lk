const { branchFilter } = require("../branchAccess");
const Event = require("../models/Event");
const mongoose = require("mongoose");
const logger = require("../../../shared/logger");
const { parsePagination } = require("../../../shared/pagination");
const { cloudinary, isCloudinaryConfigured } = require("../../../shared/cloudinary");
const { pickFields } = require("../../../shared/securityUtils");

const ALLOWED_EVENT_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "time",
  "location",
  "capacity",
  "status",
  "coverImage",
  "videoUrl",
  "videoUrls",
  "gallery",
  "highlights",
  "speaker",
  "socialLinks",
];

// Helper function to calculate exact end date and time of an event
const getEventEndDateTime = (dateVal, timeStr) => {
  if (!dateVal) return new Date();

  let year, month, day;

  if (typeof dateVal === "string") {
    const cleanDateStr = dateVal.includes("T") ? dateVal.split("T")[0] : dateVal;
    const parts = cleanDateStr.split("-");
    if (parts.length === 3) {
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    }
  }

  if (year === undefined || isNaN(year)) {
    const d = new Date(dateVal);
    year = d.getFullYear();
    month = d.getMonth();
    day = d.getDate();
  }

  let hours = 23;
  let minutes = 59;
  let seconds = 59;

  if (timeStr && typeof timeStr === "string" && timeStr.trim().length > 0) {
    let targetTime = timeStr.trim();
    const hasRange = targetTime.includes("-") || targetTime.toLowerCase().includes(" to ");

    if (targetTime.includes("-")) {
      const splitTime = targetTime.split("-");
      targetTime = splitTime[1].trim();
    } else if (targetTime.toLowerCase().includes(" to ")) {
      const splitTime = targetTime.toLowerCase().split(" to ");
      targetTime = splitTime[1].trim();
    }

    const timeMatch = targetTime.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (timeMatch) {
      let h = parseInt(timeMatch[1], 10);
      let m = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      const ampm = timeMatch[3] ? timeMatch[3].toLowerCase() : null;

      if (ampm === "pm" && h < 12) h += 12;
      if (ampm === "am" && h === 12) h = 0;

      if (!hasRange) {
        h += 2;
      }

      hours = h;
      minutes = m;
      seconds = 0;
    }
  }

  return new Date(year, month, day, hours, minutes, seconds);
};

// Resilient in-memory cache for instantaneous (0ms) responses & network fault tolerance
let eventsCache = [];
let isEventsCacheLoaded = false;

const getEventsCache = () => eventsCache;

// Helper to filter and compute dynamic statuses
const processEventsList = (list, status, category, now = new Date()) => {
  let filtered = list || [];
  if (category && category !== "All") {
    filtered = filtered.filter(e => (e.category || "").toLowerCase() === category.toLowerCase());
  }

  const processed = filtered.map((evt) => {
    const endDateTime = getEventEndDateTime(evt.date, evt.time);
    const computedStatus = evt.status === "draft" ? "draft" : (now > endDateTime ? "past" : "upcoming");
    return {
      ...evt,
      status: computedStatus,
    };
  });

  if (status && status !== "All") {
    return processed.filter(e => e.status === status);
  }
  return processed;
};

const fs = require("fs");
const path = require("path");

const backupFilePath = path.join(__dirname, "../data/events_backup.json");

// Helper to safely persist cache to disk in background (debounced to avoid disk thrashing)
let backupTimeout = null;
const saveBackupAsync = () => {
  if (backupTimeout) return;
  backupTimeout = setTimeout(() => {
    backupTimeout = null;
    try {
      const dataDir = path.dirname(backupFilePath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFile(backupFilePath, JSON.stringify(eventsCache.filter(e => e.status !== "draft"), null, 2), (err) => {
        if (err) logger.warn({ err: err.message }, "Failed to save events backup");
      });
    } catch (err) {
      logger.warn({ err: err.message }, "Save backup error");
    }
  }, 2000);
};

// Static uploads directory
const { eventUploads: uploadsDir } = require("../../../shared/storage");

// Helper to save base64 data to static upload file so API and cache remain ultra-lightweight
const saveBase64ToFile = (dataUri) => {
  if (!dataUri || typeof dataUri !== "string" || !dataUri.startsWith("data:image")) {
    return dataUri;
  }
  const match = dataUri.match(/^data:image\/(png|jpe?g|gif|webp|avif);base64,(.+)$/);
  if (!match) return dataUri;
  let ext = match[1].toLowerCase();
  if (ext === "jpeg") ext = "jpg";
  const filename = require("node:crypto").randomUUID() + "." + ext;
  try {
    const buffer = Buffer.from(match[2], "base64");
    if (!require("../../../shared/validation/media").matchesHeader(buffer, "image/" + ext)) return "";
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    return `/uploads/${filename}`;
  } catch (err) {
    logger.warn({ err: err.message }, "Error saving base64 to file");
    return dataUri;
  }
};

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
]);

const isValidYouTubeUrl = (raw) => {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    return ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
};

const sanitizeVideoUrls = (rawList, legacyUrl) => {
  const combined = [];
  if (Array.isArray(rawList)) {
    combined.push(...rawList);
  }
  if (typeof legacyUrl === "string" && legacyUrl.trim()) {
    combined.push(legacyUrl);
  }
  const seen = new Set();
  const clean = [];
  for (const item of combined) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    if (!isValidYouTubeUrl(trimmed)) continue;
    seen.add(trimmed);
    clean.push(trimmed);
  }
  return clean;
};

// Ensure all event images are clean static URLs, not multi-megabyte base64 strings
const sanitizeEvent = (evt) => {
  if (!evt) return evt;
  let cover = evt.coverImage;
  let gallery = evt.gallery;
  const cleanVideoUrls = sanitizeVideoUrls(evt.videoUrls, evt.videoUrl);
  const primaryVideoUrl = cleanVideoUrls[0] || "";

  if (cover && cover.startsWith("data:image")) {
    cover = saveBase64ToFile(cover);
  }

  if (Array.isArray(gallery)) {
    gallery = gallery.map((g, idx) => {
      let url = typeof g === "string" ? g : (g?.url || "");
      const caption = (typeof g === "object" && g?.caption) ? g.caption : `Photo ${idx + 1}`;
      if (url && url.startsWith("data:image")) {
        url = saveBase64ToFile(url);
      }
      return {
        _id: (typeof g === "object" && (g._id || g.id)) ? (g._id || g.id) : `g_${Date.now()}_${idx}`,
        url,
        caption,
      };
    });
  }

  const cleanEvt = {
    ...evt,
    coverImage: cover,
    videoUrl: primaryVideoUrl,
    videoUrls: cleanVideoUrls,
    gallery: gallery || [],
  };

  return cleanEvt;
};

// Prime in-memory events cache on server boot
const seedInitialEvents = async () => {
  // 1. Immediately load local disk backup if exists for instant 0ms cold boot
  try {
    if (fs.existsSync(backupFilePath)) {
      const fileData = fs.readFileSync(backupFilePath, "utf8");
      const parsed = JSON.parse(fileData);
      if (Array.isArray(parsed) && parsed.length > 0) {
        eventsCache = parsed.map(sanitizeEvent);
        isEventsCacheLoaded = true;
      }
    }
  } catch (e) {
    logger.warn({ err: e.message }, "Local events backup notice");
  }

  // 2. Fetch full events from MongoDB
  try {
    const docs = await Event.find().select("-__v").sort({ date: -1 }).limit(500).lean().maxTimeMS(6000);
    if (Array.isArray(docs) && docs.length > 0) {
      eventsCache = docs.map((doc) => sanitizeEvent(doc));
      isEventsCacheLoaded = true;
      saveBackupAsync();
    }
  } catch (err) {
    logger.warn({ err: err.message }, "Initial events database load notice");
  }
};

// GET /api/events?status=upcoming|past&page=1&limit=50
const getEvents = async (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  const { status, category } = req.query;
  const { page, limit, skip } = parsePagination(req.query);

  // Format list: lightweight response with clean static URLs
  const formatList = (list) => {
    const visible = req.manageEvents ? list : list.filter(e => e.status !== "draft");
    return processEventsList(visible, status, category).map((evt) => {
      let gallery = [];
      if (Array.isArray(evt.gallery) && evt.gallery.length > 0) {
        gallery = evt.gallery.map((g, idx) => ({
          _id: g._id || g.id || `g_${idx}`,
          url: typeof g === "string" ? g : (g.url || ""),
          caption: g.caption || "Event Photo",
        }));
      }
      return {
        ...evt,
        gallery,
      };
    });
  };

  const sendPaginated = (allFormatted) => {
    const total = allFormatted.length;
    const paged = allFormatted.slice(skip, skip + limit);
    return res.json({
      success: true,
      count: paged.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      data: paged,
    });
  };

  // 1. If cache is loaded, return immediately for instant 0ms UI
  if (req.manageEvents) {
    res.setHeader("Cache-Control", "private, no-store");
    const docs = await Event.find(branchFilter(req.user)).select("-__v").sort({ date: -1 })
      .limit(500).lean().maxTimeMS(5000);
    return sendPaginated(formatList(docs.map(sanitizeEvent)));
  }
  if (isEventsCacheLoaded && eventsCache.length > 0) {
    sendPaginated(formatList(eventsCache));

    // Background silent refresh with short timeout
    Event.find().select("-__v").sort({ date: -1 }).limit(500).lean().maxTimeMS(5000)
      .then((fresh) => {
        if (Array.isArray(fresh) && fresh.length > 0) {
          const freshMap = new Map(fresh.map(d => [String(d._id), d]));
          const nowTime = Date.now();
          eventsCache.forEach(cached => {
            const id = String(cached._id || cached.id);
            const isRecent = cached.createdAt && (nowTime - new Date(cached.createdAt).getTime() < 60000);
            if (isRecent && !freshMap.has(id)) {
              fresh.unshift(cached);
            } else if (freshMap.has(id)) {
              const freshItem = freshMap.get(id);
              const cachedUpdated = new Date(cached.updatedAt || 0).getTime();
              const freshUpdated = new Date(freshItem.updatedAt || 0).getTime();
              if (cachedUpdated >= freshUpdated || (cached.coverImage && cached.coverImage !== freshItem.coverImage)) {
                // Keep the fresher in-memory update & image
                const idx = fresh.findIndex(f => String(f._id) === id);
                if (idx !== -1) fresh[idx] = { ...freshItem, ...cached };
              }
            }
          });
          eventsCache = fresh.map(sanitizeEvent);
          saveBackupAsync();
        }
      })
      .catch(() => {});
    return;
  }

  // 2. If cache not loaded yet, query DB directly
  try {
    const events = await Event.find().select("-__v").sort({ date: -1 }).limit(500).lean().maxTimeMS(5000);
    if (Array.isArray(events) && events.length > 0) {
      eventsCache = events.map(sanitizeEvent);
      isEventsCacheLoaded = true;
      saveBackupAsync();
    }
    return sendPaginated(formatList(eventsCache));
  } catch (error) {
    logger.warn({ err: error.message }, "Serving events from resilient fallback cache");
    return sendPaginated(formatList(eventsCache));
  }
};

// GET /api/events/:id
const getEventById = async (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  const eventId = String(req.params.id);

  if (req.manageEvents) res.setHeader("Cache-Control", "private, no-store");
  const scope = req.manageEvents ? branchFilter(req.user) : { status: { $ne: "draft" } };
  if (!req.manageEvents) {
    const cached = eventsCache.find(e => e.status !== "draft" && String(e._id || e.id) === eventId);
    if (cached) return res.json({ success: true, data: cached });
  }
  if (mongoose.isObjectIdOrHexString(eventId)) {
    const event = await Event.findOne({ _id: eventId, ...scope }).lean().maxTimeMS(3000);
    if (event) return res.json({ success: true, data: sanitizeEvent(event) });
  }
  return res.status(404).json({ success: false, message: "Event not found" });
};

// POST /api/events (Create Event)
const createEvent = async (req, res, next) => {
  try {
    let eventData = pickFields(req.body, ALLOWED_EVENT_FIELDS);
    if (eventData.status !== "draft" && eventData.date) {
      const endDateTime = getEventEndDateTime(eventData.date, eventData.time);
      const now = new Date();
      eventData.status = now > endDateTime ? "past" : "upcoming";
    }

    eventData.branch = branchFilter(req.user).branch || req.body.branch;
    eventData.createdBy = req.user.name || "TRACE";
    eventData._id = new mongoose.Types.ObjectId();
    eventData.registeredCount = 0;
    eventData.createdAt = new Date().toISOString();
    eventData.updatedAt = new Date().toISOString();
    eventData = sanitizeEvent(eventData);

    const saved = await new Event(eventData).save();
    const data = saved.toObject();
    eventsCache = [data, ...eventsCache];
    isEventsCacheLoaded = true;
    saveBackupAsync();
    return res.status(201).json({ success: true, message: "Event created successfully", data });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/events/:id (Update Event)
const updateEvent = async (req, res, next) => {
  try {
    const eventId = String(req.params.id);
    let eventData = pickFields(req.body, ALLOWED_EVENT_FIELDS);

    if (eventData.status !== "draft" && eventData.date) {
      const endDateTime = getEventEndDateTime(eventData.date, eventData.time);
      const now = new Date();
      eventData.status = now > endDateTime ? "past" : "upcoming";
    }
    eventData.updatedAt = new Date().toISOString();

    // Clean video URL: trim whitespace
    if (typeof eventData.videoUrl === "string") {
      eventData.videoUrl = eventData.videoUrl.trim();
    }
    const changes = sanitizeEvent(eventData);
    if (eventData.gallery === undefined) delete changes.gallery;
    if (eventData.coverImage === undefined) delete changes.coverImage;
    if (eventData.videoUrls === undefined && eventData.videoUrl === undefined) {
      delete changes.videoUrls;
      delete changes.videoUrl;
    }
    const data = await Event.findOneAndUpdate(
      { _id: eventId, ...branchFilter(req.user) }, { $set: changes },
      { returnDocument: "after", runValidators: true }
    ).lean();
    if (!data) return res.status(404).json({ success: false, message: "Event not found" });
    eventsCache = [data, ...eventsCache.filter(e => String(e._id || e.id) !== eventId)];
    saveBackupAsync();
    return res.json({ success: true, message: "Event updated successfully", data });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/events/:id (Delete Event)
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findOneAndDelete({ _id: req.params.id, ...branchFilter(req.user) });
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    eventsCache = eventsCache.filter(e => String(e._id || e.id) !== req.params.id);
    saveBackupAsync();
    const Registration = require("../models/Registration");
    await Registration.deleteMany({ eventId: event._id });
    return res.json({ success: true, message: "Event deleted successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  seedInitialEvents,
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventsCache,
  getEventEndDateTime,
};
