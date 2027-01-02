const { branchFilter, canManage } = require("../branchAccess");

async function registrationFilter(user) {
  const scope = branchFilter(user);
  if (!scope.branch) return {};
  const eventIds = await Event.distinct("_id", scope);
  return { eventId: { $in: eventIds } };
}

const Registration = require("../models/Registration");
const Event = require("../models/Event");
const { isObjectIdOrHexString } = require("mongoose");
const { randomBytes } = require("node:crypto");
const logger = require("../../../shared/logger");
const { sendEmail } = require("../../../shared/emailHelper");
const { parsePagination } = require("../../../shared/pagination");
const { getEventEndDateTime } = require("./eventController");

const duplicateRegistrationMessage = "This email address is already registered for the event.";

// POST /api/registrations
const registerForEvent = async (req, res) => {
  try {
    const { eventId, name, email, contactNumber, notes = "" } = req.body ?? {};

    if (![name, email, contactNumber].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ success: false, message: "Please fill in all required fields (name, email, contact number)." });
    }

    if (typeof eventId !== "string" || !isObjectIdOrHexString(eventId)) {
      return res.status(400).json({ success: false, message: "Please select a valid event." });
    }

    if (name.trim().length > 150 || typeof notes !== "string" || notes.length > 2000) {
      return res.status(400).json({ success: false, message: "Please enter a name of up to 150 characters and notes of up to 2,000 characters." });
    }

    const emailClean = email.trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (emailClean.length > 254 || !emailRegex.test(emailClean)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }

    const cleanPhone = contactNumber.replace(/[\s\-()]/g, "");
    if (contactNumber.trim().length > 40 || !/^\+?[0-9]{9,15}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: "Please enter a valid contact phone number." });
    }

    const event = await Event.findById(eventId);
    if (!event || event.status === "draft") {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (await Registration.exists({ eventId, email: emailClean })) {
      return res.status(409).json({ success: false, message: duplicateRegistrationMessage });
    }

    if (event.status === "past" || getEventEndDateTime(event.date, event.time) < new Date()) {
      return res.status(400).json({ success: false, message: "Cannot register for past events." });
    }

    // Atomically reserve a slot if capacity is available
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: "upcoming",
        $expr: { $lt: ["$registeredCount", "$capacity"] },
      },
      { $inc: { registeredCount: 1 } },
      { returnDocument: 'after' }
    );

    if (!updatedEvent) {
      return res.status(400).json({ success: false, message: "Sorry, this event is fully booked or closed for registration." });
    }

    let registration;
    try {
      registration = await Registration.create({
        eventId: updatedEvent._id,
        eventTitle: updatedEvent.title,
        eventDate: updatedEvent.date,
        eventLocation: updatedEvent.location,
        name: name.trim(),
        email: emailClean,
        contactNumber: contactNumber.trim(),
        notes: notes.trim(),
        ticketId: `EVT-${randomBytes(5).toString("hex").toUpperCase()}`,
        status: "Confirmed",
      });
    } catch (saveErr) {
      // Revert reservation on failure
      await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } });
      if (saveErr.code === 11000 && saveErr.keyPattern?.email) {
        return res.status(409).json({ success: false, message: duplicateRegistrationMessage });
      }
      throw saveErr;
    }

    const notification = await sendEmail({
      to: "connect@trace.lk",
      subject: "New TRACE event registration",
      text: [
        "A new attendee registered for a TRACE event.",
        "",
        `Attendee: ${registration.name}`,
        `Event: ${registration.eventTitle}`,
        `Registration reference: ${registration.ticketId}`,
        "",
        "See Events & Spaces → Registrations in the TRACE Admin Portal for the attendee's contact details.",
      ].join("\n"),
      allowTestFallback: false,
    });
    if (!notification.success) {
      logger.warn({ registrationId: registration._id }, "Event registration was saved but its notification email could not be delivered");
    }

    res.status(201).json({
      success: true,
      message: "Registration successful!",
      data: {
        registration,
        event: {
          title: updatedEvent.title,
          date: updatedEvent.date,
          time: updatedEvent.time,
          location: updatedEvent.location,
          description: updatedEvent.description,
        },
      },
    });
  } catch (error) {
    logger.error({ code: error.code, name: error.name }, "Event registration failed");
    res.status(500).json({ success: false, message: "Registration failed. Please try again." });
  }
};

// GET /api/registrations/user/:email
const getUserRegistrations = async (req, res) => {
  try {
    const email = req.params.email.toLowerCase().trim();

    // Verify caller identity: user can only view their own registrations unless they are an admin
    const isAdmin = canManage(req.user, "manage_registrations");
    if (!isAdmin && (!req.user || req.user.email.toLowerCase() !== email)) {
      return res.status(403).json({ success: false, message: "Access denied. You can only view your own event registrations." });
    }

    const { page, limit, skip } = parsePagination(req.query);
    const registrations = await Registration.find({ email, ...(isAdmin ? await registrationFilter(req.user) : {}) })
      .select("-__v")
      .populate("eventId", "title date time location status coverImage")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    res.json({ success: true, count: registrations.length, page, data: registrations });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch user registrations", error: error.message });
  }
};

// GET /api/registrations/event/:eventId
const getEventRegistrations = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const registrations = await Registration.find({ $and: [{ eventId: req.params.eventId }, await registrationFilter(req.user)] })
      .select("-__v")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    res.json({ success: true, count: registrations.length, page, data: registrations });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch event registrations", error: error.message });
  }
};

// GET /api/registrations (All registrations for Admin Dashboard with pagination)
const getAllRegistrations = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const { page, limit, skip } = parsePagination(req.query);

  try {
    const filter = await registrationFilter(req.user);
    const [registrations, total] = await Promise.all([
      Registration.find(filter)
        .select("-__v")
        .populate("eventId", "title date time location status coverImage")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Registration.countDocuments(filter),
    ]);
    res.json({
      success: true,
      count: registrations.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: registrations,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch registrations", error: error.message });
  }
};

// PUT /api/registrations/:id (Update status / notes)
const updateRegistration = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const registration = await Registration.findOne({ _id: req.params.id, ...await registrationFilter(req.user) });
    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    if (status) registration.status = status;
    if (notes !== undefined) registration.notes = notes;

    await registration.save();

    res.json({ success: true, message: "Registration updated successfully", data: registration });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update registration", error: error.message });
  }
};

// DELETE /api/registrations/:id (Cancel registration)
const deleteRegistration = async (req, res) => {
  try {
    const scope = canManage(req.user, "manage_registrations")
      ? await registrationFilter(req.user)
      : { email: req.user.email.trim().toLowerCase() };
    const registration = await Registration.findOneAndDelete({ _id: req.params.id, ...scope });
    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration not found" });
    }
    if (registration.eventId) {
      await Event.findOneAndUpdate(
        { _id: registration.eventId, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      ).catch(() => req.log?.error({ event: "registration_count_failed" }, "Registration count needs reconciliation"));
    }

    res.json({ success: true, message: "Registration cancelled successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to cancel registration", error: error.message });
  }
};

module.exports = {
  registerForEvent,
  getUserRegistrations,
  getEventRegistrations,
  getAllRegistrations,
  updateRegistration,
  deleteRegistration,
};
