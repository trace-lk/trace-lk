const express = require("express");
const router = express.Router();
const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require("../controllers/eventController");

const { protect, authorize } = require("../../../common/middleware/authMiddleware");

router.get("/", getEvents);
router.get("/:id", getEventById);
router.post("/", protect, authorize("admin", "super_admin", "branch_admin", "user"), createEvent);
router.put("/:id", protect, authorize("admin", "super_admin", "branch_admin", "user"), updateEvent);
router.delete("/:id", protect, authorize("admin", "super_admin", "branch_admin"), deleteEvent);

module.exports = router;
