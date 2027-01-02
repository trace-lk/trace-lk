const { requirePermission } = require("../branchAccess");
const { validate } = require("../../../shared/middleware/validate");
const express = require("express");
const router = express.Router();
const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require("../controllers/eventController");

const { protect, authorize } = require("../../../shared/middleware/authMiddleware");

const management = [protect, authorize("admin", "super_admin", "branch_admin"),
  requirePermission("manage_events"), (req, res, next) => {
    req.manageEvents = true;
    next();
  }];
router.get("/manage/list", ...management, getEvents);
router.get("/manage/item/:id", ...management, getEventById);
router.get("/", getEvents);
router.get("/:id", getEventById);
router.post("/", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_events"), validate("eventCreate"), createEvent);
router.put("/:id", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_events"), validate("eventUpdate"), updateEvent);
router.delete("/:id", protect, authorize("admin", "super_admin", "branch_admin"), requirePermission("manage_events"), deleteEvent);

module.exports = router;
