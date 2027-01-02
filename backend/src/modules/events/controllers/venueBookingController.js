const { branchFilter, canManage } = require("../branchAccess");
const Venue = require("../models/Venue");
const mongoose = require("mongoose");
const VenueBooking = require("../models/VenueBooking");
const { sendEmail } = require("../../../shared/emailHelper");
const logger = require("../../../shared/logger");
const { parsePagination } = require("../../../shared/pagination");
const { escapeHtml, safeErrorDetail } = require("../../../shared/securityUtils");

// GET /api/venue-bookings (Fetch venue booking inquiries with pagination)
const getAllVenueBookings = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const { page, limit, skip } = parsePagination(req.query);

  try {
    const scope = branchFilter(req.user);
    const [bookings, total] = await Promise.all([
      VenueBooking.find(scope).select("-__v").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      VenueBooking.countDocuments(scope),
    ]);
    res.json({
      success: true,
      count: bookings.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: bookings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch venue bookings", error: safeErrorDetail(error) });
  }
};

// GET /api/venue-bookings/user/:email (Fetch bookings by user email)
const getUserVenueBookings = async (req, res) => {
  try {
    const email = (req.params.email || "").trim().toLowerCase();

    // Verify caller authorization
    const isAdmin = canManage(req.user, "manage_spaces");
    if (!isAdmin && (!req.user || req.user.email.toLowerCase() !== email)) {
      return res.status(403).json({ success: false, message: "Access denied. You can only view your own venue booking inquiries." });
    }

    const { page, limit, skip } = parsePagination(req.query);
    const bookings = await VenueBooking.find({
      email, ...(isAdmin ? branchFilter(req.user) : {}),
    }).select("-__v").sort({ createdAt: -1 }).skip(skip).limit(limit).lean();

    res.json({ success: true, count: bookings.length, page, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch user venue bookings", error: safeErrorDetail(error) });
  }
};

// POST /api/venue-bookings (Create new venue booking inquiry)
const createVenueBooking = async (req, res) => {
  try {
    const { venueId, name, email, phone, eventTitle, eventDate, durationHours, guests, notes, price } = req.body;

    let { venueName, branch } = req.body;
    if (mongoose.isObjectIdOrHexString(venueId)) {
      const venue = await Venue.findById(venueId).select("name branch").lean();
      if (!venue) return res.status(404).json({ success: false, message: "Venue not found" });
      venueName = venue.name;
      branch = venue.branch;
    }

    if (!venueName || !name || !email || !phone || !eventTitle || !eventDate) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields (Name, Email, Phone, Event Title, Date)."
      });
    }

    const emailClean = String(email).trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(emailClean)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }

    const cleanPhone = String(phone).replace(/[\s\-()]/g, "");
    if (!/^\+?[0-9]{9,15}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: "Please enter a valid contact phone number." });
    }

    const bookingRef = "VBOOK-" + Math.floor(100000 + Math.random() * 900000);

    const booking = new VenueBooking({
      bookingRef,
      venueId: venueId || "",
      venueName,
      branch: branch || "TRACE Expert City (Colombo)",
      name,
      email: email.trim().toLowerCase(),
      phone,
      eventTitle,
      eventDate,
      durationHours: Number(durationHours) || 4,
      guests: Number(guests) || 50,
      notes: notes || "",
      price: price || "Rs. 25,000 / hr",
      status: "Pending",
    });

    await booking.save();

    // 1. Dispatch Instant Real-Time Email Notification to connect@trace.lk (HTML-escaped)
    const safeRef = escapeHtml(bookingRef);
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(emailClean);
    const safePhone = escapeHtml(phone);
    const safeVenueName = escapeHtml(venueName);
    const safeBranch = escapeHtml(branch || "TRACE Expert City (Colombo)");
    const safeEventTitle = escapeHtml(eventTitle);
    const safeEventDate = escapeHtml(eventDate);
    const safeDuration = escapeHtml(Number(durationHours) || 4);
    const safeGuests = escapeHtml(Number(guests) || 50);
    const safeNotes = notes ? escapeHtml(notes).replace(/\n/g, "<br/>") : "";

    const adminEmailSubject = `🏢 New Venue Booking Inquiry [${bookingRef}]: ${venueName} - ${name}`;
    const adminEmailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
          .card { max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%); color: #ffffff; padding: 24px; text-align: center; }
          .header h2 { margin: 0; font-size: 22px; font-weight: 800; }
          .header p { margin: 6px 0 0 0; color: #a5b4fc; font-size: 13px; }
          .content { padding: 28px; }
          .section-title { font-size: 13px; font-weight: 800; color: #5d4df6; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; margin-top: 15px; }
          .grid-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 15px; }
          .field-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; }
          .field-label { color: #64748b; font-weight: 600; }
          .field-value { color: #0f172a; font-weight: 700; }
          .ref-badge { background: #eef2ff; color: #5d4df6; font-weight: 800; padding: 4px 10px; border-radius: 6px; font-family: monospace; }
          .notes-box { background: #fefce8; border: 1px solid #fef08a; padding: 12px 16px; border-radius: 8px; font-size: 13px; color: #854d0e; font-style: italic; }
          .footer { background: #f1f5f9; text-align: center; padding: 16px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <h2>🏢 New Venue Reservation Inquiry</h2>
            <p>TRACE Event Hub • Real-Time Inquiry Notification</p>
          </div>

          <div class="content">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px;">
              <span class="section-title" style="margin:0;">BOOKING REFERENCE:</span>
              <span class="ref-badge">${safeRef}</span>
            </div>

            <div class="section-title">👤 INQUIRER CONTACT DETAILS</div>
            <div class="grid-box">
              <div className="field-row">
                <span class="field-label">Full Name:</span>
                <span class="field-value">${safeName}</span>
              </div>
              <div className="field-row">
                <span class="field-label">Email Address:</span>
                <span class="field-value"><a href="mailto:${safeEmail}" style="color:#5d4df6;">${safeEmail}</a></span>
              </div>
              <div className="field-row" style="margin-bottom:0;">
                <span class="field-label">Phone Number:</span>
                <span class="field-value"><a href="tel:${safePhone}" style="color:#059669;">${safePhone}</a></span>
              </div>
            </div>

            <div class="section-title">📍 VENUE & EVENT DETAILS</div>
            <div class="grid-box">
              <div className="field-row">
                <span class="field-label">Venue / Space:</span>
                <span class="field-value" style="color:#5d4df6;">${safeVenueName}</span>
              </div>
              <div className="field-row">
                <span class="field-label">TRACE Branch:</span>
                <span class="field-value">${safeBranch}</span>
              </div>
              <div className="field-row">
                <span class="field-label">Event Title / Purpose:</span>
                <span class="field-value">${safeEventTitle}</span>
              </div>
              <div className="field-row">
                <span class="field-label">Target Event Date:</span>
                <span class="field-value">${safeEventDate}</span>
              </div>
              <div className="field-row">
                <span class="field-label">Duration:</span>
                <span class="field-value">${safeDuration} Hours</span>
              </div>
              <div className="field-row" style="margin-bottom:0;">
                <span class="field-label">Expected Attendees:</span>
                <span class="field-value">${safeGuests} Guests</span>
              </div>
            </div>

            ${safeNotes ? `
              <div class="section-title">📝 SPECIAL REQUIREMENTS / NOTES</div>
              <div class="notes-box">
                "${safeNotes}"
              </div>
            ` : ''}

            <div style="text-align: center; margin-top: 24px;">
              <a href="mailto:${safeEmail}" style="background: #5d4df6; color: #ffffff; padding: 12px 24px; border-radius: 10px; font-weight: 700; text-decoration: none; display: inline-block;">
                ✉️ Reply Direct to Inquirer (${safeName})
              </a>
            </div>
          </div>

          <div class="footer">
            Received via TRACE Event Hub Space Booking Portal.<br/>
            Clicking Reply in your mail client will send directly to ${safeEmail}.
          </div>
        </div>
      </body>
      </html>
    `;

    // Asynchronously dispatch email to connect@trace.lk
    sendEmail({
      to: "connect@trace.lk",
      replyTo: emailClean,
      subject: adminEmailSubject,
      html: adminEmailHtml,
    }).catch((err) => logger.error({ err: err.message }, "Error sending inquiry email to connect@trace.lk"));

    // 2. Dispatch Confirmation Copy to the User
    const userConfirmationSubject = `📋 TRACE Event Hub - Space Inquiry Received (${bookingRef})`;
    const userConfirmationHtml = `
      <!DOCTYPE html>
      <html>
      <body style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 20px; color: #334155;">
        <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
          <div style="background: #1e1b4b; color: #ffffff; padding: 20px; text-align: center;">
            <h2 style="margin: 0; font-size: 20px;">🏢 TRACE Event Hub</h2>
            <p style="margin: 4px 0 0 0; color: #a5b4fc; font-size: 13px;">Booking Inquiry Confirmation</p>
          </div>
          <div style="padding: 24px;">
            <p>Dear <strong>${safeName}</strong>,</p>
            <p>Thank you for inquiring about <strong>${safeVenueName}</strong> (${safeBranch}). We have received your space reservation request!</p>
            <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <div style="margin-bottom: 6px;">🔖 <strong>Booking Reference:</strong> <span style="color:#5d4df6;font-weight:700;font-family:monospace;">${safeRef}</span></div>
              <div style="margin-bottom: 6px;">📍 <strong>Venue Space:</strong> <strong>${safeVenueName}</strong></div>
              <div style="margin-bottom: 6px;">📅 <strong>Target Date:</strong> <strong>${safeEventDate}</strong> (${safeDuration} hours)</div>
              <div>👥 <strong>Event Purpose:</strong> ${safeEventTitle}</div>
            </div>
            <p style="font-size: 13px; color: #64748b;">Our team at <strong>connect@trace.lk</strong> is reviewing space availability and will reach out to you shortly via phone or email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    sendEmail({
      to: emailClean,
      subject: userConfirmationSubject,
      html: userConfirmationHtml,
    }).catch((err) => logger.error({ err: err.message }, "Error sending user confirmation email"));

    res.status(201).json({ success: true, message: "Venue booking inquiry submitted successfully! Notification sent to connect@trace.lk.", data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create venue booking", error: safeErrorDetail(error) });
  }
};

// PUT /api/venue-bookings/:id (Update status/notes)
const updateVenueBookingStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const idOrRef = req.params.id;
    let query = {};
    if (mongoose.Types.ObjectId.isValid(idOrRef)) {
      query = { $or: [{ _id: idOrRef }, { bookingRef: idOrRef }] };
    } else {
      query = { bookingRef: idOrRef };
    }
    const booking = await VenueBooking.findOne({ ...query, ...branchFilter(req.user) });

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking inquiry not found" });
    }

    if (status) booking.status = status;
    if (notes !== undefined) booking.notes = notes;

    await booking.save();
    res.json({ success: true, message: "Booking status updated successfully!", data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update booking status" });
  }
};

// DELETE /api/venue-bookings/:id (Delete booking)
const deleteVenueBooking = async (req, res) => {
  try {
    const idOrRef = req.params.id;
    let query = {};
    if (mongoose.Types.ObjectId.isValid(idOrRef)) {
      query = { $or: [{ _id: idOrRef }, { bookingRef: idOrRef }] };
    } else {
      query = { bookingRef: idOrRef };
    }
    const booking = await VenueBooking.findOneAndDelete({ ...query, ...branchFilter(req.user) });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking inquiry not found" });
    }
    res.json({ success: true, message: "Booking deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete booking" });
  }
};

// Seed initial sample venue bookings if database is empty - Do NOT inject demo bookings once deleted
const seedInitialVenueBookings = async () => {
  try {
    await VenueBooking.estimatedDocumentCount();
  } catch (err) {
    logger.error({ err: err.message }, "Error checking venue bookings collection");
  }
};

module.exports = {
  getAllVenueBookings,
  getUserVenueBookings,
  createVenueBooking,
  updateVenueBookingStatus,
  deleteVenueBooking,
  seedInitialVenueBookings,
};
