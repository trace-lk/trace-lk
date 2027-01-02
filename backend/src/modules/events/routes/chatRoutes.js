const { validate } = require("../../../shared/middleware/validate");
const express = require("express");
const router = express.Router();
const { handleChatMessage } = require("../controllers/chatController");

// POST /api/chat/message - Send prompt to AI chatbot
router.post("/message", validate("chat"), handleChatMessage);

module.exports = router;
