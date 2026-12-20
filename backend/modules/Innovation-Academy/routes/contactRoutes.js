import express from 'express';
import {
  submitContactMessage,
  getAllContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
  getMyContactMessages,
  participantReplyContactMessage,
} from '../controllers/contactController.js';
import { protect, adminOnly } from '../middleware/auth.js';
import validateModule from '../../../common/middleware/validate.js';
import schemasModule from '../../../common/validation/schemas.js';

const { validateBody } = validateModule;
const { contactCreateSchema } = schemasModule;

const router = express.Router();

router.post('/', validateBody(contactCreateSchema), submitContactMessage);
router.get('/my-messages', protect, getMyContactMessages);
router.post('/:id/reply', protect, participantReplyContactMessage);
router.get('/', protect, adminOnly, getAllContactMessages);
router.put('/:id', protect, adminOnly, updateContactMessageStatus);
router.delete('/:id', protect, adminOnly, deleteContactMessage);

export default router;

