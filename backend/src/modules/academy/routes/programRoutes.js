'use strict';
const { validate } = require("../../../shared/middleware/validate");
const express = require('express');
const {
  getPrograms,
  getProgramBySlug,
  createProgram,
  updateProgram,
  deleteProgram,
} = require('../controllers/programController.js');
const { protect, adminOnly } = require('../middleware/auth.js');

const router = express.Router();

router.route('/').get(getPrograms).post(protect, adminOnly, validate("programCreate"), createProgram);
router
  .route('/:slug')
  .get(getProgramBySlug)
  .put(protect, adminOnly, validate("programUpdate"), updateProgram)
  .delete(protect, adminOnly, deleteProgram);

module.exports = router;

