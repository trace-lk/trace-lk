'use strict';
const { validate } = require("../../../shared/middleware/validate");
const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  register,
  login,
  refreshSession,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyResetCode,
  resetPassword,
} = require('../controllers/authController.js');
const { protect } = require('../middleware/auth.js');

const router = express.Router();

const academyAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many authentication requests. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/register', academyAuthLimiter, validate("register"), register);
router.post('/login', academyAuthLimiter, validate("login"), login);
router.post('/refresh', academyAuthLimiter, refreshSession);
router.post('/logout', logout);
router.post('/forgot-password', academyAuthLimiter, validate("forgot"), forgotPassword);
router.post('/verify-reset-code', academyAuthLimiter, validate("verifyCode"), verifyResetCode);
router.post('/reset-password', academyAuthLimiter, validate("resetAcademy"), resetPassword);
router.get('/me', protect, getMe);
router.put('/profile', protect, validate("academyProfile"), updateProfile);
router.put('/password', protect, validate("password"), changePassword);

require("../../../shared/auth/sessions").sessionRoutes(router, protect);

module.exports = router;
