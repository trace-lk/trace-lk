'use strict';
const { validate } = require("../../../shared/middleware/validate");
const express = require('express');
const {
  getAdminStats,
  getParticipantOverview,
  getNotifications,
  markNotificationRead,
  getAllParticipants,
  deleteParticipant,
  updateParticipantRole,
} = require('../controllers/userController.js');
const { protect, adminOnly } = require('../middleware/auth.js');

const router = express.Router();

router.get('/admin-stats', protect, adminOnly, getAdminStats);
router.get('/admin/stats', protect, adminOnly, getAdminStats);
router.get('/participants', protect, adminOnly, getAllParticipants);
router.put('/participants/:id/role', protect, adminOnly, validate("academyRole"), updateParticipantRole);
router.delete('/participants/:id', protect, adminOnly, deleteParticipant);
router.get('/participant-overview', protect, getParticipantOverview);
router.get('/participant/overview', protect, getParticipantOverview);
router.get('/notifications', protect, getNotifications);
router.put('/notifications/:id/read', protect, markNotificationRead);

module.exports = router;

