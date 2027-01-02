'use strict';
const { isProduction } = require("../../../shared/config");
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User.js');
const { mockStore } = require('../config/mockStore.js');
const { sendPasswordResetEmail } = require('../utils/emailService.js');
const { connectDB } = require('../config/db.js');
const sessions = require('../../../shared/auth/sessions');
const sessionCookies = require('../../../shared/auth/sessionCookies.js');
const logger = require('../../../shared/logger.js');
const securityUtils = require('../../../shared/securityUtils.js');

const { generateSecureOtp, hashOtp, verifyHashedOtp } = securityUtils;

const {
  verifyJwt,
  clearAuthCookies,
  getRefreshTokenFromRequest,
} = sessionCookies;

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Register a new user
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, organization } = req.body ?? {};

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password',
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }

    if (isDbConnected()) {
      const existingUser = await User.findOne({ email: cleanEmail });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email address already exists.',
        });
      }

      const user = await User.create({
        name,
        email: cleanEmail,
        password,
        phone: phone || '',
        organization: organization || '',
        role: 'participant',
      });

      // Unified auth bridge: sync new Academy account to main Event & Space users collection
      try {
        const mainCol = mongoose.connection.collection('users');
        const existsMain = await mainCol.findOne({ email: cleanEmail });
        if (!existsMain) {
          await mainCol.insertOne({
            name: user.name,
            email: cleanEmail,
            password: user.password,
            contactNumber: user.phone || '',
            avatar: user.avatar || '',
            role: 'user',
            branch: 'TRACE Main Branch (Colombo)',
            permissions: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
      } catch {}

      if (!await sessions.start(req, res, user, 'academy')) return;
      return res.status(201).json({
        success: true,
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          organization: user.organization,
        },
        message: 'Account created successfully. Welcome to TRACE Sri Lanka!',
      });
    }

    // In-memory fallback (development only; fail-closed in production)
    if (isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }
    const existing = mockStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const newUser = {
      _id: `mock_usr_${Date.now()}`,
      id: `mock_usr_${Date.now()}`,
      name,
      email: cleanEmail,
      password: bcrypt.hashSync(password, 10),
      role: 'participant',
      phone: phone || '',
      organization: organization || '',
      bio: '',
      avatar: '',
      createdAt: new Date(),
    };

    mockStore.users.push(newUser);
    if (!await sessions.start(req, res, newUser, 'academy')) return;

    res.status(201).json({
      success: true,
      user: {
        id: newUser.id,
        _id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        phone: newUser.phone,
        organization: newUser.organization,
      },
      message: 'Account created successfully. Welcome to TRACE Sri Lanka!',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password',
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }

    if (isDbConnected()) {
      let user = await User.findOne({ email: cleanEmail });

      // Unified auth bridge: if user registered on Event & Space first, auto-provision in Innovation Academy
      if (!user) {
        const mainUser = await mongoose.connection.collection('users').findOne({ email: cleanEmail });
        if (mainUser && mainUser.password && (await bcrypt.compare(password, mainUser.password))) {
          const mappedRole = ['admin', 'super_admin'].includes(mainUser.role)
            ? 'admin'
            : 'participant';
          user = await User.create({
            name: mainUser.name || cleanEmail.split('@')[0],
            email: cleanEmail,
            password,
            phone: mainUser.contactNumber || '',
            organization: mainUser.branch || '',
            avatar: mainUser.avatar || '',
            role: mappedRole,
          });
        }
      }

      if (!user) {
        logger.warn(
          { event: 'academy_login_failed', reason: 'unknown_account', ip: req.ip, requestId: req.id },
          '[SECURITY] Failed Academy login attempt'
        );
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        logger.warn(
          { event: 'academy_login_failed', reason: 'invalid_password', ip: req.ip, requestId: req.id },
          '[SECURITY] Failed Academy login attempt'
        );
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      if (!await sessions.start(req, res, user, 'academy')) return;
      return res.json({
        success: true,
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          organization: user.organization,
          bio: user.bio,
          avatar: user.avatar,
        },
        message: `Welcome back, ${user.name}!`,
      });
    }

    // In-memory fallback (development only; fail-closed in production)
    if (isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }
    const user = mockStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = bcrypt.compareSync(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!await sessions.start(req, res, user, 'academy')) return;
    res.json({
      success: true,
      user: {
        id: user.id,
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        organization: user.organization,
        bio: user.bio,
        avatar: user.avatar,
      },
      message: `Welcome back, ${user.name}!`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
const getMe = async (req, res, next) => {
  try {
    if (req.user) {
      const { _id, id, name, email, role, phone, organization, bio, avatar, createdAt, updatedAt } = req.user;
      return res.json({ success: true, user: {
        _id: _id || id, id: id || _id, name, email, role, phone, organization, bio, avatar, createdAt, updatedAt,
      } });
    }
    return res.status(401).json({ success: false, message: 'Not authorized' });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { name, phone, organization, bio, avatar } = req.body;

    if (isDbConnected()) {
      const user = await User.findById(userId);
      if (user) {
        if (name) user.name = name;
        if (phone !== undefined) user.phone = phone;
        if (organization !== undefined) user.organization = organization;
        if (bio !== undefined) user.bio = bio;
        if (avatar !== undefined) user.avatar = avatar;

        const updated = await user.save();
        const safeUser = updated.toObject ? updated.toObject() : { ...updated };
        delete safeUser.password;
        delete safeUser.tokenVersion;
        delete safeUser.resetPasswordCode;
        delete safeUser.resetPasswordExpires;
        return res.json({
          success: true,
          message: 'Profile updated successfully',
          user: safeUser,
        });
      }
    }

    if (isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }

    // In-memory fallback (development only)
    const user = mockStore.users.find((u) => u._id === userId || u.id === userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (organization !== undefined) user.organization = organization;
    if (bio !== undefined) user.bio = bio;
    if (avatar !== undefined) user.avatar = avatar;

    const { password, resetPasswordCode, resetPasswordExpires, tokenVersion, ...safeUser } = user;
    res.json({ success: true, message: 'Profile updated successfully', user: safeUser });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
const changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both current and new password',
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    if (isDbConnected()) {
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Current password does not match' });
      }
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      user.password = newPassword;
      await user.save();
      if (!await sessions.start(req, res, user, 'academy')) return;
      return res.json({ success: true, message: 'Password updated successfully' });
    }

    if (isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }

    // In-memory fallback (development only)
    const user = mockStore.users.find((u) => u._id === userId || u.id === userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = bcrypt.compareSync(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password does not match' });
    }

    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.password = bcrypt.hashSync(newPassword, 10);
    if (!await sessions.start(req, res, user, 'academy')) return;
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password - Request 6-digit Reset Code
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your registered email address.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user;

    if (isDbConnected()) {
      user = await User.findOne({ email: cleanEmail });
    } else if (!isProduction()) {
      user = mockStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    } else {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }

    const response = { success: true, message: 'If the account exists, a reset code will be sent.' };
    if (!user) return res.json(response);

    // Generate cryptographically secure 6-digit numeric OTP code and store SHA-256 hash
    const resetCode = generateSecureOtp();
    const hashedResetCode = hashOtp(resetCode);
    const expiryTime = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    if (isDbConnected()) {
      user.resetPasswordCode = hashedResetCode;
      user.resetPasswordExpires = expiryTime;
      await user.save();
    } else {
      user.resetPasswordCode = hashedResetCode;
      user.resetPasswordExpires = expiryTime;
    }

    // Send email via emailService
    const emailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      code: resetCode,
    });

    if (!emailResult.sent) logger.error({ event: 'password_reset_mail_failed' }, 'Reset dispatch failed');
    res.json(response);
  } catch (error) {
    next(error);
  }
};

// @desc    Verify 6-digit Reset Code
const verifyResetCode = async (req, res, next) => {
  try {
    const { email, code } = req.body ?? {};

    if (typeof email !== 'string' || !email.trim() || !code) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and verification code.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanCode = code.toString().trim();
    let user;

    if (isDbConnected()) {
      user = await User.findOne({ email: cleanEmail });
    } else if (!isProduction()) {
      user = mockStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    } else {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address.',
      });
    }

    if (!verifyHashedOtp(cleanCode, user.resetPasswordCode)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code. Please check the code and try again.',
      });
    }

    if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new one.',
      });
    }

    res.json({
      success: true,
      message: 'Verification code confirmed. You may now enter your new password.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password with verified 6-digit code
const resetPassword = async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body ?? {};

    if (typeof email !== 'string' || typeof newPassword !== 'string' || !email.trim() || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email, verification code, and new password.',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanCode = code.toString().trim();
    let user;

    if (isDbConnected()) {
      user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'No account found with this email address.',
        });
      }

      if (!verifyHashedOtp(cleanCode, user.resetPasswordCode)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid verification code.',
        });
      }

      if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Verification code has expired. Please request a new code.',
        });
      }

      user.$where = { resetPasswordCode: user.resetPasswordCode, resetPasswordExpires: { $gt: new Date() } };
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      user.password = newPassword;
      user.resetPasswordCode = null;
      user.resetPasswordExpires = null;
      await user.save();

      return res.json({
        success: true,
        message: 'Password reset successful! You can now log in with your new password.',
      });
    }

    if (isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }

    // In-memory fallback (development only)
    user = mockStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address.',
      });
    }

    if (!verifyHashedOtp(cleanCode, user.resetPasswordCode)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code.',
      });
    }

    if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.password = bcrypt.hashSync(newPassword, 10);
    user.resetPasswordCode = null;
    user.resetPasswordExpires = null;

    res.json({
      success: true,
      message: 'Password reset successful! You can now log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Exchange valid refresh cookie/token for a new short-lived access token
const refreshSession = async (req, res, next) => {
  try {
    const incomingToken = getRefreshTokenFromRequest(req, 'academy');
    if (!incomingToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token is required.',
      });
    }

    const decoded = verifyJwt(incomingToken, 'academy');
    if (!decoded || !decoded.id || decoded.tokenType !== 'refresh') {
      clearAuthCookies(res, 'academy');
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token.',
      });
    }

    let user = null;
    if (isDbConnected()) {
      user = await User.findById(decoded.id).select('-password');

    } else if (!isProduction()) {
      user = mockStore.users.find(
        (u) =>
          String(u._id || u.id) === decoded.id
      );
    }

    if (!user || (user.tokenVersion || 0) !== decoded.tokenVersion) {
      clearAuthCookies(res, 'academy');
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    if (!await sessions.refresh(req, res, user, decoded, 'academy')) return;

    return res.json({
      success: true,
      user: {
        id: user._id || user.id,
        _id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        organization: user.organization,
        bio: user.bio,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear httpOnly auth cookies and end Academy session
const logout = sessions.logout('academy');

module.exports = { register, login, getMe, updateProfile, changePassword, forgotPassword, verifyResetCode, resetPassword, refreshSession, logout };
