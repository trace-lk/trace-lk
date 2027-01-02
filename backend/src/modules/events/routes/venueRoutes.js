const { requirePermission } = require("../branchAccess");
const { validate } = require("../../../shared/middleware/validate");
const express = require("express");
const router = express.Router();
const {
  getVenues,
  createVenue,
  updateVenue,
  deleteVenue,
} = require("../controllers/venueController");

const { protect, authorize } = require("../../../shared/middleware/authMiddleware");

router.get("/", getVenues);
router.post("/", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_spaces"), validate("venueCreate"), createVenue);
router.put("/:id", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_spaces"), validate("venueUpdate"), updateVenue);
router.delete("/:id", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_spaces"), deleteVenue);

module.exports = router;
