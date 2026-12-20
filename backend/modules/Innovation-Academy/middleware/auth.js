import mongoose from 'mongoose';
import User from '../models/User.js';
import { mockStore } from '../config/mockStore.js';
import sessionCookies from '../../../common/auth/sessionCookies.js';
import logger from '../../../common/logger.js';

const { getAccessTokenFromRequest, verifyJwt } = sessionCookies;

const resolveAcademyUserFromDb = async (decoded) => {
  let user = await User.findById(decoded.id).select('-password');
  if (!user && decoded.email) {
    user = await User.findOne({ email: String(decoded.email).toLowerCase().trim() }).select('-password');
  }
  return user;
};

export const protect = async (req, res, next) => {
  const token = getAccessTokenFromRequest(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided. Please log in.',
    });
  }

  const decoded = verifyJwt(token);
  if (!decoded || !decoded.id || decoded.tokenType === 'refresh') {
    logger.warn(
      { event: 'academy_auth_unauthorized', method: req.method, path: req.originalUrl, ip: req.ip, requestId: req.id },
      '[SECURITY] Rejected invalid or expired Academy token'
    );
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token invalid or expired. Please log in again.',
    });
  }

  if (mongoose.connection.readyState === 1) {
    try {
      const user = await resolveAcademyUserFromDb(decoded);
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

  if (process.env.NODE_ENV !== 'production') {
    const mockUser = mockStore.users.find(
      (u) =>
        String(u._id || u.id) === String(decoded.id) ||
        (decoded.email && u.email?.toLowerCase() === String(decoded.email).toLowerCase())
    );
    if (mockUser) {
      const { password, ...safeUser } = mockUser;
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

export const adminOnly = (req, res, next) => {
  if (req.user && ['admin', 'super_admin', 'branch_admin'].includes(req.user.role)) {
    next();
  } else {
    logger.warn(
      {
        event: 'academy_auth_forbidden',
        method: req.method,
        path: req.originalUrl,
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

export const optionalAuth = async (req, res, next) => {
  const token = getAccessTokenFromRequest(req);
  if (!token) return next();

  const decoded = verifyJwt(token);
  if (!decoded || !decoded.id || decoded.tokenType === 'refresh') return next();

  if (mongoose.connection.readyState === 1) {
    try {
      const user = await resolveAcademyUserFromDb(decoded);
      if (user) req.user = user;
    } catch {
      // Leave unauthenticated on transient DB errors in optionalAuth
    }
  } else if (process.env.NODE_ENV !== 'production') {
    const mockUser = mockStore.users.find(
      (u) =>
        String(u._id || u.id) === String(decoded.id) ||
        (decoded.email && u.email?.toLowerCase() === String(decoded.email).toLowerCase())
    );
    if (mockUser) {
      const { password, ...safeUser } = mockUser;
      req.user = safeUser;
    }
  }

  next();
};
