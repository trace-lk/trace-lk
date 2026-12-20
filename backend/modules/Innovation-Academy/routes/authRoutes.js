import express from 'express';
import rateLimit from 'express-rate-limit';
import {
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
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const academyAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many authentication requests. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, forwardedHeader: false },
});

router.post('/register', academyAuthLimiter, register);
router.post('/login', academyAuthLimiter, login);
router.post('/refresh', academyAuthLimiter, refreshSession);
router.post('/logout', logout);
router.post('/forgot-password', academyAuthLimiter, forgotPassword);
router.post('/verify-reset-code', academyAuthLimiter, verifyResetCode);
router.post('/reset-password', academyAuthLimiter, resetPassword);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);

export default router;
