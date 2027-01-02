const { isProduction } = require("../../../shared/config");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const sessions = require("../../../shared/auth/sessions");
const {
  verifyJwt: verifyToken,
  clearAuthCookies,
  getRefreshTokenFromRequest,
} = require("../../../shared/auth/sessionCookies");
const crypto = require("crypto");
const logger = require("../../../shared/logger");
const { parsePagination } = require("../../../shared/pagination");
const {
  escapeHtml,
  generateSecureOtp,
  hashOtp,
  verifyHashedOtp,
  safeErrorDetail,
} = require("../../../shared/securityUtils");

// Sync Event & Space user record to Innovation Academy users collection (unified single account)
const syncToAcademyUser = async (userDoc, previousHash = null) => {
  try {
    if (mongoose.connection.readyState !== 1 || !userDoc?.email) return;
    const acadCol = mongoose.connection.collection("academy_users");
    const emailClean = userDoc.email.toLowerCase().trim();
    const mappedRole = ["admin", "super_admin"].includes(userDoc.role) ? "admin" : "participant";
    const existing = await acadCol.findOne({ email: emailClean });
    if (!existing) {
      await acadCol.insertOne({
        name: userDoc.name,
        email: emailClean,
        password: userDoc.password,
        phone: userDoc.contactNumber || "",
        organization: "",
        bio: "",
        avatar: userDoc.avatar || "",
        role: mappedRole,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    } else if (previousHash && existing.password === previousHash) {
      // Only propagate changes to a previously mirrored credential. Match the old
      // hash atomically so a separate Academy password cannot be overwritten.
      await acadCol.updateOne(
        { _id: existing._id, password: previousHash },
        { $set: { password: userDoc.password, updatedAt: new Date() }, $inc: { tokenVersion: 1 } }
      );
    }
  } catch (err) {
    logger.warn({ err: err.message }, "Cross-module user sync notice");
  }
};

// POST /api/auth/signup
const signupUser = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, contactNumber } = req.body ?? {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ success: false, message: "Please provide Name, Email, and Password." });
    }

    const emailClean = String(email).toLowerCase().trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(emailClean)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address (e.g. name@domain.com)." });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match. Please double-check your password." });
    }

    let cleanPhone = "";
    if (contactNumber && String(contactNumber).trim()) {
      cleanPhone = String(contactNumber).trim();
      const stripped = cleanPhone.replace(/[\s\-()]/g, "");
      if (!/^\+?[0-9]{9,15}$/.test(stripped)) {
        return res.status(400).json({ success: false, message: "Please enter a valid contact phone number (e.g. +94 77 123 4567 or 077 123 4567)." });
      }
    }

    // Check if email already registered
    const existingUser = await User.findOne({ email: emailClean });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "An account with this email address already exists. Please log in." });
    }

    // Enforce role: "user" for all public registrations to prevent privilege escalation
    const user = new User({
      name: String(name).trim(),
      email: emailClean,
      password,
      contactNumber: cleanPhone,
      role: "user",
    });

    await user.save();
    await syncToAcademyUser(user);

    if (!await sessions.start(req, res, user, "events")) return;

    res.status(201).json({
      success: true,
      message: "Account created successfully!",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          contactNumber: user.contactNumber,
          avatar: user.avatar || "",
          role: user.role,
          branch: user.branch, permissions: user.permissions,
          mustChangePassword: Boolean(user.mustChangePassword),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Signup failed", error: safeErrorDetail(error) });
  }
};

// POST /api/auth/login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ success: false, message: "Please provide both Email and Password." });
    }

    const emailClean = email.toLowerCase().trim();
    let user = await User.findOne({ email: emailClean });

    // Unified auth bridge: if user registered on Innovation Academy first, auto-provision in Event & Space
    if (!user && mongoose.connection.readyState === 1) {
      const acadUser = await mongoose.connection.collection("academy_users").findOne({ email: emailClean });
      if (acadUser && acadUser.password && (await bcrypt.compare(password, acadUser.password))) {
        user = new User({
          name: acadUser.name || emailClean.split("@")[0],
          email: emailClean,
          password,
          contactNumber: acadUser.phone || "",
          avatar: acadUser.avatar || "",
          role: acadUser.role === "admin" ? "admin" : "user",
        });
        await user.save();
      }
    }

    if (!user) {
      logger.warn(
        { event: "auth_login_failed", reason: "unknown_account", ip: req.ip, requestId: req.id },
        "[SECURITY] Failed login attempt"
      );
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logger.warn(
        { event: "auth_login_failed", reason: "invalid_password", ip: req.ip, requestId: req.id },
        "[SECURITY] Failed login attempt"
      );
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    if (!await sessions.start(req, res, user, "events")) return;
    syncToAcademyUser(user).catch(() => {});

    res.json({
      success: true,
      message: user.mustChangePassword
        ? "Logged in. Please change your temporary password immediately."
        : "Logged in successfully!",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          contactNumber: user.contactNumber,
          avatar: user.avatar || "",
          role: user.role,
          branch: user.branch, permissions: user.permissions,
          mustChangePassword: Boolean(user.mustChangePassword),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Login failed" });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        contactNumber: req.user.contactNumber,
        avatar: req.user.avatar || "",
        role: req.user.role,
        branch: req.user.branch, permissions: req.user.permissions,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch profile" });
  }
};

// PUT /api/auth/profile
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (req.body.name) user.name = req.body.name;
    if (req.body.contactNumber !== undefined) user.contactNumber = req.body.contactNumber;
    if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
    if (req.body.email) {
      const emailClean = req.body.email.toLowerCase().trim();
      if (emailClean !== user.email) {
        const existing = await User.findOne({ email: emailClean });
        if (existing) {
          return res.status(400).json({ success: false, message: "Email is already in use by another account." });
        }
        user.branchInvite = undefined;
        user.resetPasswordOtp = undefined;
        user.resetPasswordOtpExpires = undefined;
        user.email = emailClean;
      }
    }

    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully!",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        contactNumber: user.contactNumber,
        avatar: user.avatar || "",
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update profile" });
  }
};

// PUT /api/auth/change-password (Change password for logged-in user)
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: "Please provide both Current Password and New Password." });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: "New password must be at least 8 characters long." });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found." });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Incorrect current password. Please try again." });
    }

    // Set new password (the pre-save hook in User.js automatically hashes it with bcrypt)
    const previousHash = user.password;
    user.password = newPassword;
    user.mustChangePassword = false;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    await syncToAcademyUser(user, previousHash);

    logger.info({ event: "password_changed", requestId: req.id }, "[AUTH] Password changed successfully");

    if (!await sessions.start(req, res, user, "events")) return;
    res.json({
      success: true,
      message: "Password changed successfully!",
      data: { refreshed: true },
    });
  } catch (error) {
    logger.error({ err: error.message }, "Change password error");
    res.status(500).json({ success: false, message: "Failed to change password", error: safeErrorDetail(error) });
  }
};

// POST /api/auth/refresh (Exchange valid refresh cookie or token for a new short-lived access token)
const refreshTokenUser = async (req, res) => {
  try {
    const incomingToken = getRefreshTokenFromRequest(req);

    if (!incomingToken) {
      return res.status(401).json({ success: false, message: "Refresh token is required" });
    }

    const decoded = verifyToken(incomingToken);
    if (!decoded || !decoded.id || decoded.tokenType !== "refresh") {
      return res.status(401).json({ success: false, message: "Invalid or expired refresh token" });
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: "User account no longer exists" });
    }

    if ((user.tokenVersion || 0) !== decoded.tokenVersion) {
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: "Refresh token has been revoked" });
    }

    if (!await sessions.refresh(req, res, user, decoded, "events")) return;

    return res.json({
      success: true,
      data: { refreshed: true },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to refresh token" });
  }
};

// POST /api/auth/logout (Revoke the current device session and clear httpOnly auth cookies)
const logoutUser = sessions.logout("events");

// Seed default Admin User if none exists (reads password from ADMIN_SEED_PASSWORD env var and forces password change on first login)
const seedAdminUser = async () => {
  try {
    const seedEmail = (process.env.ADMIN_SEED_EMAIL || "admin@trace.lk").toLowerCase().trim();
    const adminExists = await User.findOne({ $or: [{ email: seedEmail }, { role: "admin" }] });
    if (!adminExists) {
      const seedPassword = process.env.ADMIN_SEED_PASSWORD;
      if (!seedPassword || seedPassword.length < 8) {
        logger.info("No admin user found in DB. Set ADMIN_SEED_PASSWORD (min 8 chars) in .env to seed an initial admin.");
        return;
      }
      const admin = new User({
        name: "TRACE Admin",
        email: seedEmail,
        password: seedPassword,
        contactNumber: "+94 11 234 5678",
        role: "admin",
        mustChangePassword: true,
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80",
      });
      await admin.save();
      await syncToAcademyUser(admin, seedPassword);
      logger.info({ email: seedEmail }, "Initial Admin user seeded with mustChangePassword=true");
    }
  } catch (err) {
    logger.error({ err: err.message }, "Error seeding admin user");
  }
};

// GET /api/auth/users (Get registered users for Admin with pagination)
const getAllUsers = async (req, res) => {
  res.setHeader("Cache-Control", "private, max-age=15");
  const { page, limit, skip } = parsePagination(req.query);

  try {
    const [users, total] = await Promise.all([
      User.find()
        .select("name email contactNumber role branch permissions avatar createdAt updatedAt mustChangePassword")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(),
    ]);
    res.json({
      success: true,
      count: users.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: users,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch registered users" });
  }
};

// DELETE /api/auth/users/:id (Delete a user account)
const deleteUser = async (req, res) => {
  try {
    if (String(req.user?._id) === String(req.params.id)) {
      return res.status(400).json({ success: false, message: "You cannot delete your own active administrator account." });
    }
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (targetUser.role === "super_admin" && req.user?.role !== "super_admin") {
      return res.status(403).json({ success: false, message: "Only a super administrator can delete a super_admin account." });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "User account deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete user", error: safeErrorDetail(error) });
  }
};

// PUT /api/auth/users/:id (Update admin account details)
const updateUserAdminDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found." });
    }

    if (user.role === "super_admin" && req.user?.role !== "super_admin") {
      return res.status(403).json({ success: false, message: "Only a super administrator can modify a super_admin account." });
    }

    if (req.body.name) user.name = req.body.name;
    if (req.body.branch || req.body.permissions) user.tokenVersion = (user.tokenVersion || 0) + 1;
    if (req.body.branch) user.branch = req.body.branch;
    if (req.body.permissions) user.permissions = req.body.permissions;
    if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
    if (req.body.contactNumber !== undefined) user.contactNumber = req.body.contactNumber;

    await user.save();

    res.json({
      success: true,
      message: `Admin details for ${user.name} updated successfully!`,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        branch: user.branch,
        permissions: user.permissions,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update admin details", error: safeErrorDetail(error) });
  }
};

const nodemailer = require("nodemailer");

// Nodemailer Email Transport Helper
const sendRealEmail = async ({ to, subject, html }) => {
  try {
    let transporter;
    const cleanUser = (process.env.EMAIL_USER || "").trim();
    const cleanPass = (process.env.EMAIL_PASS || "").replace(/\s+/g, "").trim();

    const isRealConfigured =
      cleanUser &&
      cleanPass &&
      !cleanUser.includes("your_gmail_address");

    if (isRealConfigured) {
      logger.info("Dispatching email via SMTP");
      transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || "smtp.gmail.com",
        port: parseInt(process.env.EMAIL_PORT || "587", 10),
        secure: false, // 587 uses STARTTLS
        auth: {
          user: cleanUser,
          pass: cleanPass,
        },
      });
    } else {
      if (isProduction()) {
        throw new Error("SMTP is not configured");
      }
      logger.info({ to }, "Sending test email via Ethereal SMTP fallback");
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }

    const info = await transporter.sendMail({
      from: `"TRACE Event Hub Admin" <${process.env.EMAIL_USER || "admin@trace.lk"}>`,
      to,
      subject,
      html,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    return { success: true, messageId: info.messageId, previewUrl };
  } catch (err) {
    logger.error({ err: err.message }, "Nodemailer dispatch error");
    return { success: false, error: err.message };
  }
};

// Setup instructions contain no credentials or account identifiers in the URL.
async function dispatchSetup(user, assignment) {
  const subject = "TRACE Event Hub account setup";
  const branch = assignment.branch;
  const permissions = assignment.permissions || [];
  const html = [
    "<p>Hello " + escapeHtml(user.name) + ",</p>",
    "<p>TRACE Event Hub access for " + escapeHtml(branch) + ".</p>",
    "<p>Permissions: " + permissions.map(p => escapeHtml(p.replaceAll("_", " "))).join(", ") + "</p>",
    '<p><a href="https://www.tracesrilanka.lk/events?forgot-password">Set up your password</a> using the code sent to this email address.</p>',
    "<p>New invitations expire after 24 hours. If you did not expect this message, contact TRACE.</p>",
  ].join("");
  const result = await sendRealEmail({ to: user.email, subject, html });
  if (!result.success) throw new Error("Setup email unavailable");
  return {
    recipient: user.email, subject, adminName: user.name, branchName: branch, email: user.email,
    grantedPermissions: permissions, sentAt: new Date().toISOString(),
  };
}

const createBranchAdmin = async (req, res, next) => {
  try {
    const { name, branch, permissions = ["manage_events", "manage_registrations"] } = req.body;
    const email = req.body.email.toLowerCase();
    let user = await User.findOne({ email });
    if (user && !["user", "branch_admin"].includes(user.role)) {
      return res.status(403).json({ success: false, message: "Cannot replace a central administrator." });
    }
    if (!user) {
      user = new User({ name, email, role: "user", password: crypto.randomBytes(32).toString("base64url") });
    }
    // An existing account may never have verified its email address. Grant a
    // new role only after mailbox verification and successful password setup.
    const existingAdmin = user.role === "branch_admin";
    if (!user.isNew) user.$where = { email, role: user.role };
    if (existingAdmin) {
      user.branch = branch;
      user.permissions = permissions;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    } else {
      user.branchInvite = { email, branch, permissions, expiresAt: new Date(Date.now() + 86400000) };
      user.resetPasswordOtp = undefined;
      user.resetPasswordOtpExpires = undefined;
    }
    const emailNotification = await dispatchSetup(user, { branch, permissions });
    await user.save();
    req.log?.info({ event: "branch_invitation", actorId: req.user._id, targetId: user._id }, "Branch assignment saved");
    return res.status(201).json({
      success: true,
      message: existingAdmin ? "Branch access updated." : "Invitation sent. Access starts after email verification.",
      data: { id: user._id, name: user.name, email, role: user.role, branch, permissions },
      emailNotification,
    });
  } catch (error) {
    next(error);
  }
};

const sendEmailCredentials = async (req, res, next) => {
  try {
    const { userId, email } = req.body;
    if (!userId && !email) return res.status(400).json({ success: false, message: "Account required." });
    const user = await User.findOne({
      ...(userId && { _id: userId }),
      ...(email && { email: email.toLowerCase() }),
    });
    if (!user) return res.status(404).json({ success: false, message: "User account not found." });
    if (user.role === "super_admin" && req.user.role !== "super_admin") {
      return res.status(403).json({ success: false, message: "Permission denied." });
    }
    const pending = user.branchInvite;
    if (pending && (pending.email !== user.email || !(pending.expiresAt > new Date()))) {
      return res.status(409).json({ success: false, message: "Please issue a new branch invitation." });
    }
    const emailNotification = await dispatchSetup(user, pending || user);
    return res.json({ success: true, message: "Setup instructions sent.", emailNotification });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/forgot-password (Request 6-digit verification code to reset password)
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ success: false, message: "Please provide your email address." });
    }

    const emailClean = email.toLowerCase().trim();
    const user = await User.findOne({ email: emailClean });
    const response = { success: true, message: "If the account exists, a reset code will be sent." };
    if (!user) return res.json(response);

    // Generate cryptographically secure 6-digit numeric OTP code
    const otp = generateSecureOtp();

    // Hash OTP with SHA-256 before saving to database
    const hashedOtp = hashOtp(otp);

    // Code expires in 15 minutes
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    user.resetPasswordOtp = hashedOtp;
    user.resetPasswordOtpExpires = expires;
    await user.save();

    logger.info({ email: user.email }, "[AUTH] Password reset code generated");

    const emailSubject = `🔐 TRACE Event Hub - Password Reset Code: ${otp}`;
    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <body style="font-family: Arial, sans-serif; background-color: #f1f5f9; padding: 24px; color: #334155; margin: 0;">
        <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 16px rgba(0,0,0,0.08);">
          <div style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%); color: #ffffff; padding: 28px 20px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px;">🔐 TRACE Event Hub</h2>
            <p style="margin: 6px 0 0 0; color: #c7d2fe; font-size: 13px;">Security & Password Recovery</p>
          </div>
          <div style="padding: 28px 24px;">
            <p style="font-size: 15px; margin-top: 0;">Hello <strong>${escapeHtml(user.name)}</strong>,</p>
            <p style="font-size: 14px; color: #475569; line-height: 1.5;">
              We received a request to reset the password for your TRACE Event Hub account (<strong>${escapeHtml(user.email)}</strong>).
            </p>
            <p style="font-size: 14px; color: #475569; line-height: 1.5;">
              Please use the 6-digit verification code below to set your new password:
            </p>

            <div style="background: #f8fafc; border: 2px dashed #6366f1; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
              <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">Your 6-Digit Reset Code</div>
              <div style="font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #4338ca; font-family: monospace;">${otp}</div>
              <div style="font-size: 12px; color: #e11d48; margin-top: 10px; font-weight: 600;">⏰ Valid for 15 minutes only</div>
            </div>

            <p style="font-size: 13px; color: #64748b; margin-bottom: 0; line-height: 1.5;">
              If you didn't request a password reset, you can safely ignore this email. Your current password remains active and secure.
            </p>
          </div>
          <div style="background: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
            TRACE Expert City, Colombo &bull; Enterprise Event Hub &bull; Need help? Contact <a href="mailto:admin@trace.lk" style="color:#6366f1;text-decoration:none;">admin@trace.lk</a>
          </div>
        </div>
      </body>
      </html>
    `;

    const emailResult = await sendRealEmail({
      to: user.email,
      subject: emailSubject,
      html: emailHtml,
    });

    if (!emailResult.success) logger.error({ event: "password_reset_mail_failed" }, "Reset dispatch failed");
    res.json(response);
  } catch (error) {
    logger.error({ err: error.message }, "Forgot password error");
    res.status(500).json({ success: false, message: "Failed to send password reset code." });
  }
};

// POST /api/auth/verify-reset-otp (Validate 6-digit verification code)
const verifyResetOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Please provide email and the 6-digit code." });
    }

    const emailClean = email.toLowerCase().trim();
    const user = await User.findOne({ email: emailClean });
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found." });
    }

    if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      return res.status(400).json({ success: false, message: "No active password reset request found. Please request a new code." });
    }

    if (new Date() > user.resetPasswordOtpExpires) {
      return res.status(400).json({ success: false, message: "Verification code has expired. Please request a new one." });
    }

    if (!verifyHashedOtp(otp, user.resetPasswordOtp)) {
      return res.status(400).json({ success: false, message: "Invalid verification code. Please check and try again." });
    }

    res.json({ success: true, message: "Verification code validated successfully." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Verification failed.", error: safeErrorDetail(error) });
  }
};

// POST /api/auth/reset-password (Set new password using verified 6-digit code)
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body ?? {};
    if (typeof email !== "string" || typeof newPassword !== "string" || !email.trim() || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: "Please provide email, verification code, and new password." });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    }

    const emailClean = email.toLowerCase().trim();
    const user = await User.findOne({ email: emailClean });
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found." });
    }

    if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      return res.status(400).json({ success: false, message: "No active password reset request found. Please request a new code." });
    }

    if (new Date() > user.resetPasswordOtpExpires) {
      return res.status(400).json({ success: false, message: "Verification code has expired. Please request a new code." });
    }

    if (!verifyHashedOtp(otp, user.resetPasswordOtp)) {
      return res.status(400).json({ success: false, message: "Invalid verification code. Please check and try again." });
    }

    // Set new password (the pre-save hook will automatically hash with bcrypt)
    const previousHash = user.password;
    // Only the request which consumes this exact, unexpired code can commit.
    user.$where = {
      email: emailClean, resetPasswordOtp: user.resetPasswordOtp,
      resetPasswordOtpExpires: { $gt: new Date() }, role: user.role,
    };
    const invite = user.branchInvite;
    if (user.role === "user" && invite?.email === emailClean && invite.expiresAt > new Date()) {
      user.role = "branch_admin";
      user.branch = invite.branch;
      user.permissions = [...invite.permissions];
    }
    user.branchInvite = undefined;
    user.password = newPassword;
    user.mustChangePassword = false;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.resetPasswordOtp = undefined;
    user.resetPasswordOtpExpires = undefined;
    await user.save();
    await syncToAcademyUser(user, previousHash);

    logger.info({ email: user.email }, "[AUTH] Password successfully reset for user");

    res.json({
      success: true,
      message: "Your password has been successfully reset! You can now log in with your new password.",
    });
  } catch (error) {
    if (error.name === "DocumentNotFoundError") return res.status(400).json({ success: false, message: "Request a new verification code." });
    logger.error({ err: error.message }, "Reset password error");
    res.status(500).json({ success: false, message: "Failed to reset password." });
  }
};

module.exports = {
  signupUser,
  loginUser,
  refreshTokenUser,
  logoutUser,
  getMe,
  updateUserProfile,
  seedAdminUser,
  getAllUsers,
  deleteUser,
  updateUserAdminDetails,
  createBranchAdmin,
  sendEmailCredentials,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  changePassword,
};

