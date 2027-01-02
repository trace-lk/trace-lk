'use strict';
const { validate } = require("../../../shared/middleware/validate");
const express = require('express');
const {
  submitContactMessage,
  getAllContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
  getMyContactMessages,
  participantReplyContactMessage,
} = require('../controllers/contactController.js');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth.js');
const validateModule = require('../../../shared/middleware/validate.js');
const schemasModule = require('../../../shared/validation/schemas.js');

const { validateBody } = validateModule;
const { contactCreateSchema } = schemasModule;

const router = express.Router();

router.post('/', optionalAuth, validateBody(contactCreateSchema), submitContactMessage);
router.get('/my-messages', protect, getMyContactMessages);
router.post('/:id/reply', protect, validate("contactReply"), participantReplyContactMessage);
router.get('/', protect, adminOnly, getAllContactMessages);
router.put('/:id', protect, adminOnly, validate("contactStatus"), updateContactMessageStatus);
router.delete('/:id', protect, adminOnly, deleteContactMessage);

module.exports = router;

