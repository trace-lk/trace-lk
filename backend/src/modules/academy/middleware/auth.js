'use strict';
const { isProduction } = require("../../../shared/config");
const mongoose = require('mongoose');
const User = require('../models/User.js');
const { mockStore } = require('../config/mockStore.js');
const sessions = require('../../../shared/auth/sessions');
const sessionCookies = require('../../../shared/auth/sessionCookies.js');
const logger = require('../../../shared/logger.js');

const { getAccessTokenFromRequest, verifyJwt } = sessionCookies;

const isCurrent = (user, decoded) => user && (user.tokenVersion || 0) === decoded.tokenVersion;
const resolveAcademyUserFromDb = async (req, decoded) => {
  const user = await User.findById(decoded.id).select('-password -resetPasswordCode -resetPasswordExpires');
  return user && await sessions.authenticate(req, user, decoded, 'academy') ? user : null;
};

const protect = async (req, res, next) => {
  const token = getAccessTokenFromRequest(req, 'academy');

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided. Please log in.',
    });
  }

  const decoded = verifyJwt(token, 'academy');
  if (!decoded || !decoded.id || decoded.tokenType !== 'access') {
    logger.warn(
      { event: 'academy_auth_unauthorized', method: req.method, path: req.path, ip: req.ip, requestId: req.id },
      '[SECURITY] Rejected invalid or expired Academy token'
    );
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token invalid or expired. Please log in again.',
    });
  }

  if (mongoose.connection.readyState === 1) {
    try {
      const user = await resolveAcademyUserFromDb(req, decoded);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, user account no longer exists. Please log in again.',
        });
      }
      req.user = user;
      return next();
    } catch (err) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service temporarily unavailable. Please try again.',
      });
    }
  }

  if (!isProduction()) {
    const mockUser = mockStore.users.find(
      (u) =>
        String(u._id || u.id) === decoded.id && isCurrent(u, decoded)
    );
    if (mockUser && await sessions.authenticate(req, mockUser, decoded, 'academy')) {
      const { password, resetPasswordCode, resetPasswordExpires, ...safeUser } = mockUser;
      req.user = safeUser;
      return next();
    }
    return res.status(401).json({
      success: false,
      message: 'Not authorized, user account no longer exists. Please log in again.',
    });
  }

  return res.status(503).json({
    success: false,
    message: 'Authentication service temporarily unavailable. Please try again.',
  });
};

const adminOnly = (req, res, next) => {
  if (req.user && ['admin', 'super_admin'].includes(req.user.role)) {
    next();
  } else {
    logger.warn(
      {
        event: 'academy_auth_forbidden',
        method: req.method,
        path: req.path,
        ip: req.ip,
        role: req.user?.role || 'unauthenticated',
        requestId: req.id,
      },
      '[SECURITY] Forbidden Academy admin access attempt blocked'
    );
    res.status(403).json({
      success: false,
      message: 'Access denied: Administrator privileges required.',
    });
  }
};

const optionalAuth = async (req, res, next) => {
  const token = getAccessTokenFromRequest(req, 'academy');
  if (!token) return next();

  const decoded = verifyJwt(token, 'academy');
  if (!decoded || !decoded.id || decoded.tokenType !== 'access') return next();

  if (mongoose.connection.readyState === 1) {
    try {
      const user = await resolveAcademyUserFromDb(req, decoded);
      if (user) req.user = user;
    } catch {
      // Leave unauthenticated on transient DB errors in optionalAuth
    }
  } else if (!isProduction()) {
    const mockUser = mockStore.users.find(
      (u) =>
        String(u._id || u.id) === decoded.id && isCurrent(u, decoded)
    );
    if (mockUser && await sessions.authenticate(req, mockUser, decoded, 'academy')) {
      const { password, resetPasswordCode, resetPasswordExpires, ...safeUser } = mockUser;
      req.user = safeUser;
    }
  }

  next();
};

module.exports = { protect, adminOnly, optionalAuth };
