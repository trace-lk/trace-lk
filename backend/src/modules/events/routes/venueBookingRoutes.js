const { requirePermission } = require("../branchAccess");
const { validate } = require("../../../shared/middleware/validate");
const express = require("express");
const router = express.Router();
const {
  getAllVenueBookings,
  getUserVenueBookings,
  createVenueBooking,
  updateVenueBookingStatus,
  deleteVenueBooking,
} = require("../controllers/venueBookingController");

const { protect, authorize } = require("../../../shared/middleware/authMiddleware");
const { validateBody } = require("../../../shared/middleware/validate");
const { venueBookingCreateSchema } = require("../../../shared/validation/schemas");

// GET all venue booking inquiries (Admin)
router.get("/", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_spaces"), getAllVenueBookings);

// GET venue bookings for user by email
router.get("/user/:email", protect, getUserVenueBookings);

// POST new venue booking inquiry
router.post("/", validateBody(venueBookingCreateSchema), createVenueBooking);

// PUT update venue booking status (Admin)
router.put("/:id", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_spaces"), validate("bookingStatus"), updateVenueBookingStatus);

// DELETE venue booking inquiry (Admin)
router.delete("/:id", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_spaces"), deleteVenueBooking);

module.exports = router;
