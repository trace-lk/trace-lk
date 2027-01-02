const { requirePermission } = require("../branchAccess");
const { validate } = require("../../../shared/middleware/validate");
const express = require("express");
const router = express.Router();
const {
  registerForEvent,
  getUserRegistrations,
  getEventRegistrations,
  getAllRegistrations,
  updateRegistration,
  deleteRegistration,
} = require("../controllers/registrationController");

const { protect, authorize } = require("../../../shared/middleware/authMiddleware");
const { validateBody } = require("../../../shared/middleware/validate");
const { registrationCreateSchema } = require("../../../shared/validation/schemas");

router.post("/", validateBody(registrationCreateSchema), registerForEvent);
router.get("/", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_registrations"), getAllRegistrations);
router.get("/user/:email", protect, getUserRegistrations);
router.get("/event/:eventId", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_registrations"), getEventRegistrations);
router.put("/:id", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_registrations"), validate("registrationStatus"), updateRegistration);
router.delete("/:id", protect, deleteRegistration);

module.exports = router;
