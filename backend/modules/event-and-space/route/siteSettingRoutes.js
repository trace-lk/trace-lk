const express = require("express");
const fs = require("node:fs/promises");
const router = express.Router();
const SiteSetting = require("../model/SiteSetting");
const { protect, authorize } = require("../../../common/middleware/authMiddleware");
const { safeErrorDetail } = require("../../../common/securityUtils");
const logger = require("../../../common/logger");
const { uploadVideo } = require("../../../common/cloudinary");

// Default Fallback Hero Configuration (Exact original video & text)
const DEFAULT_HERO_SETTINGS = {
  key: "hero_settings",
  heroMediaType: "default",
  heroImageUrl: "",
  heroImages: [],
  heroVideoUrl: "",
  heroBadge: "TRACE COMMUNITY HUB, SRI LANKA",
  heroTitle: "Where innovation meets community and culture.",
  heroSubtitle:
    "Be part of Sri Lanka's largest innovation ecosystem to make an impact.",
};

// In-memory cache for 0ms response time
let cachedHeroSettings = null;

// GET /api/settings/hero - Public endpoint for frontend HeroSection
router.get("/hero", async (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");

  if (cachedHeroSettings) {
    return res.json({ success: true, data: cachedHeroSettings });
  }

  try {
    let setting = await SiteSetting.findOne({ key: "hero_settings" }).lean();
    if (!setting) {
      setting = DEFAULT_HERO_SETTINGS;
    }
    cachedHeroSettings = setting;
    res.json({ success: true, data: setting });
  } catch (error) {
    logger.error({ err: error.message }, "Error fetching hero settings");
    res.json({ success: true, data: cachedHeroSettings || DEFAULT_HERO_SETTINGS });
  }
});

// PUT /api/settings/hero - Admin endpoint to update hero media & banner
router.put("/hero", protect, authorize("admin", "super_admin", "branch_admin"), async (req, res) => {
  try {
    const { heroMediaType, heroImageUrl, heroImages, heroVideoUrl, heroBadge, heroTitle, heroSubtitle } = req.body;

    let setting = await SiteSetting.findOne({ key: "hero_settings" });
    if (!setting) {
      setting = new SiteSetting({ key: "hero_settings" });
    }

    if (heroMediaType !== undefined) setting.heroMediaType = heroMediaType;
    if (heroImageUrl !== undefined) setting.heroImageUrl = heroImageUrl;
    if (heroImages !== undefined) {
      setting.heroImages = Array.isArray(heroImages) ? heroImages.filter(Boolean).slice(0, 10) : [];
      if (setting.heroImages.length > 0 && !setting.heroImageUrl) {
        setting.heroImageUrl = setting.heroImages[0];
      }
    }
    if (heroVideoUrl !== undefined) setting.heroVideoUrl = heroVideoUrl;
    if (heroBadge !== undefined) setting.heroBadge = heroBadge;
    if (heroTitle !== undefined) setting.heroTitle = heroTitle;
    if (heroSubtitle !== undefined) setting.heroSubtitle = heroSubtitle;

    await setting.save();
    cachedHeroSettings = setting.toObject ? setting.toObject() : setting;

    logger.info(
      {
        mediaType: setting.heroMediaType,
        imagesCount: setting.heroImages ? setting.heroImages.length : 0,
        videoUrl: setting.heroVideoUrl,
      },
      "[SETTINGS] Hero settings updated"
    );

    res.json({
      success: true,
      message: "Hero section settings updated successfully!",
      data: setting,
    });
  } catch (error) {
    logger.error({ err: error.message }, "Error updating hero settings");
    res.status(500).json({ success: false, message: "Failed to update hero settings", error: safeErrorDetail(error) });
  }
});

// In-memory cache for dynamic CMS content (community, projects) — bounded to prevent cache-poisoning DoS
const cachedContentByKey = new Map();
const MAX_CACHED_CONTENT_KEYS = 50;
const setCachedContent = (key, value) => {
  if (value === null || value === undefined) return;
  if (!cachedContentByKey.has(key) && cachedContentByKey.size >= MAX_CACHED_CONTENT_KEYS) {
    const oldestKey = cachedContentByKey.keys().next().value;
    cachedContentByKey.delete(oldestKey);
  }
  cachedContentByKey.set(key, value);
};
const innovatorsKey = "content_young-innovators";

// Cloudinary validates the format on upload. Check local files before publishing them.
async function hasVideoHeader(file) {
  const handle = await fs.open(file.path, "r");
  try {
    const header = Buffer.alloc(12);
    const { bytesRead } = await handle.read(header);
    if (bytesRead < header.length) return false;
    return file.mimetype === "video/mp4"
      ? header.toString("ascii", 4, 8) === "ftyp"
      : header.readUInt32BE(0) === 0x1a45dfa3;
  } finally {
    await handle.close();
  }
}

router.post("/young-innovators/video", protect, authorize("admin", "super_admin", "branch_admin"), (req, res) => {
  uploadVideo.single("file")(req, res, async (err) => {
    if (err || !req.file) {
      const message = err?.code === "LIMIT_FILE_SIZE"
        ? "Video exceeds the 100 MB limit."
        : "Unable to upload video. Choose a valid MP4 or WebM file.";
      return res.status(400).json({ success: false, message });
    }

    const file = req.file;
    try {
      if (file.destination && !(await hasVideoHeader(file))) {
        await fs.unlink(file.path);
        return res.status(400).json({ success: false, message: "Invalid video file." });
      }
      const videoUrl = file.destination ? `/uploads/${file.filename}` : file.secure_url || file.path;
      if (!videoUrl) throw new Error("Video storage did not return a URL");
      const data = { videoUrl };
      await SiteSetting.findOneAndUpdate(
        { key: innovatorsKey },
        { $set: { data } },
        { upsert: true }
      );
      setCachedContent(innovatorsKey, data);
      res.json({ success: true, data });
    } catch (error) {
      if (file.destination) await fs.unlink(file.path).catch(() => {});
      logger.error({ err: error.message }, "Error publishing Young Innovators video");
      res.status(500).json({ success: false, message: "Could not publish the video." });
    }
  });
});

// GET /api/settings/content/:key - Public endpoint for Community & Projects dynamic data
router.get("/content/:key", async (req, res) => {
  const cleanKey = `content_${String(req.params.key || "").toLowerCase().trim()}`;
  res.setHeader("Cache-Control", cleanKey === innovatorsKey ? "no-store" : "public, max-age=60, stale-while-revalidate=300");

  if (cachedContentByKey.has(cleanKey)) {
    return res.json({ success: true, data: cachedContentByKey.get(cleanKey) });
  }

  try {
    const setting = await SiteSetting.findOne({ key: cleanKey }).lean();
    const payload = setting?.data || null;
    if (payload !== null) {
      setCachedContent(cleanKey, payload);
    }
    res.json({ success: true, data: payload });
  } catch (error) {
    logger.error({ err: error.message, key: cleanKey }, "Error fetching dynamic content");
    res.json({ success: true, data: null });
  }
});

// PUT /api/settings/content/:key - Admin endpoint to update Community or Projects data in DB
router.put("/content/:key", protect, authorize("admin", "super_admin", "branch_admin"), async (req, res) => {
  try {
    const cleanKey = `content_${String(req.params.key || "").toLowerCase().trim()}`;
    const payload = req.body?.data !== undefined ? req.body.data : req.body;

    const setting = await SiteSetting.findOneAndUpdate(
      { key: cleanKey },
      { $set: { key: cleanKey, data: payload } },
      { upsert: true, new: true }
    ).lean();

    setCachedContent(cleanKey, setting.data);
    logger.info({ key: cleanKey }, "[SETTINGS] Dynamic content updated");

    res.json({
      success: true,
      message: `Content for '${req.params.key}' updated successfully`,
      data: setting.data,
    });
  } catch (error) {
    logger.error({ err: error.message }, "Error updating dynamic content");
    res.status(500).json({ success: false, message: "Failed to update content", error: safeErrorDetail(error) });
  }
});

module.exports = router;
