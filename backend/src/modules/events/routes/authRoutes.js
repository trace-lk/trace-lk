const { validate } = require("../../../shared/middleware/validate");
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const {
  signupUser,
  loginUser,
  refreshTokenUser,
  logoutUser,
  getMe,
  updateUserProfile,
  getAllUsers,
  deleteUser,
  updateUserAdminDetails,
  createBranchAdmin,
  sendEmailCredentials,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  changePassword,
} = require("../controllers/authController");
const { protect, authorize } = require("../../../shared/middleware/authMiddleware");

// Rate limiting for auth endpoints (prevents brute-force attacks)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 requests per window
  message: { success: false, message: "Too many login attempts from this IP, please try again after 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/signup
router.post("/signup", authLimiter, validate("signup"), signupUser);

// POST /api/auth/login
router.post("/login", authLimiter, validate("login"), loginUser);

// POST /api/auth/refresh (Exchange refresh token for new access token)
router.post("/refresh", authLimiter, refreshTokenUser);

// POST /api/auth/logout (Revoke current session and clear auth cookies)
router.post("/logout", logoutUser);

// POST /api/auth/forgot-password (Request reset code)
router.post("/forgot-password", authLimiter, validate("forgot"), forgotPassword);

// POST /api/auth/verify-reset-otp (Validate reset code)
router.post("/verify-reset-otp", authLimiter, validate("verifyOtp"), verifyResetOtp);

// POST /api/auth/reset-password (Set new password)
router.post("/reset-password", authLimiter, validate("resetEvents"), resetPassword);

// POST /api/auth/create-branch-admin (Admin only)
router.post("/create-branch-admin", protect, authorize("admin", "super_admin"), validate("branchAdmin"), createBranchAdmin);

// POST /api/auth/send-credentials-email (Admin only)
router.post("/send-credentials-email", protect, authorize("admin", "super_admin"), validate("credentials"), sendEmailCredentials);

// GET /api/auth/me
router.get("/me", protect, getMe);

// PUT /api/auth/profile
router.put("/profile", protect, validate("eventProfile"), updateUserProfile);

// PUT /api/auth/change-password (Logged-in user password change)
router.put("/change-password", protect, validate("password"), changePassword);

// GET /api/auth/users (All registered users - Admin only)
router.get("/users", protect, authorize("admin", "super_admin"), getAllUsers);

// PUT /api/auth/users/:id (Update admin user details - Admin / Super Admin only)
router.put("/users/:id", protect, authorize("admin", "super_admin"), validate("adminEdit"), updateUserAdminDetails);

// DELETE /api/auth/users/:id (Admin only)
router.delete("/users/:id", protect, authorize("admin", "super_admin"), deleteUser);

require("../../../shared/auth/sessions").sessionRoutes(router, protect);

module.exports = router;
