import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { mockStore } from '../config/mockStore.js';

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('FATAL: JWT_SECRET environment variable is required.');
  }
  return process.env.JWT_SECRET;
};

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided. Please log in.',
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());

    if (mongoose.connection.readyState === 1) {
      try {
        const user = await User.findById(decoded.id).select('-password');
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
      const mockUser = mockStore.users.find((u) => String(u._id || u.id) === String(decoded.id));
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
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token invalid or expired. Please log in again.',
    });
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({
      success: false,
      message: 'Access denied: Administrator privileges required.',
    });
  }
};

export const optionalAuth = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (mongoose.connection.readyState === 1) {
      try {
        const user = await User.findById(decoded.id).select('-password');
        if (user) {
          req.user = user;
        }
      } catch (e) {
        // Leave unauthenticated on transient DB errors in optionalAuth
      }
    } else if (process.env.NODE_ENV !== 'production') {
      const mockUser = mockStore.users.find((u) => String(u._id || u.id) === String(decoded.id));
      if (mockUser) {
        const { password, ...safeUser } = mockUser;
        req.user = safeUser;
      }
    }
  } catch (err) {
    // Ignore invalid token in optionalAuth
  }
  next();
};

