'use strict';
const express = require('express');
const mongoose = require('mongoose');
const logger = require('../../shared/logger.js');

const authRoutes = require('./routes/authRoutes.js');
const programRoutes = require('./routes/programRoutes.js');
const workshopRoutes = require('./routes/workshopRoutes.js');
const facilitatorRoutes = require('./routes/facilitatorRoutes.js');
const registrationRoutes = require('./routes/registrationRoutes.js');
const visitRoutes = require('./routes/visitRoutes.js');
const contactRoutes = require('./routes/contactRoutes.js');
const userRoutes = require('./routes/userRoutes.js');
const uploadRoutes = require('./routes/uploadRoutes.js');
const User = require('./models/User.js');
const Program = require('./models/Program.js');
const { seedData } = require('./utils/seeder.js');

const router = express.Router();

let isAcademySeeded = false;
let seedingPromise = null;

const seedAcademyIfNeeded = async () => {
  if (isAcademySeeded || mongoose.connection.readyState !== 1) return;
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    try {
      const [userCount, programCount] = await Promise.all([
        User.countDocuments(),
        Program.countDocuments(),
      ]);
      if (userCount === 0 || programCount === 0) {
        await seedData();
      }
      isAcademySeeded = true;
    } catch (err) {
      logger.warn({ err: err.message }, '[Academy Seeder Notice]');
    } finally {
      seedingPromise = null;
    }
  })();

  return seedingPromise;
};

router.use(async (req, res, next) => {
  if (!isAcademySeeded && mongoose.connection.readyState === 1) {
    seedAcademyIfNeeded().catch(() => { });
  }
  next();
});

router.get('/', (req, res) => {
  res.json({
    status: 'online',
    service: 'TRACE Sri Lanka Innovation Academy API (Unified Backend)',
    version: '1.0.0',
  });
});

router.get('/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'TRACE Sri Lanka Innovation Academy Backend',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting',
    connected: mongoose.connection?.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

const publicCache = (req, res, next) => {
  if (req.method === 'GET') {
    if (req.query._t || req.headers.authorization) {
      res.setHeader('Cache-Control', 'no-store');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10, must-revalidate');
    }
  }
  next();
};

router.use('/auth', authRoutes);
router.use('/programs', publicCache, programRoutes);
router.use('/workshops', publicCache, workshopRoutes);
router.use('/facilitators', publicCache, facilitatorRoutes);
router.use('/registrations', registrationRoutes);
router.use('/visits', visitRoutes);
router.use('/contact', contactRoutes);
router.use('/users', userRoutes);
router.use('/upload', uploadRoutes);

module.exports = { router, seedAcademyIfNeeded };
