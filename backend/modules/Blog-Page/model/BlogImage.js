const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');

// Keep binary data out of article lists. Media links are public and unguessable.
const blogImageSchema = new mongoose.Schema({
  _id: { type: String, default: () => randomUUID() },
  mime: { type: String, required: true, enum: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'] },
  bytes: { type: Buffer, required: true },
}, { timestamps: true });

module.exports = mongoose.models.BlogImage || mongoose.model('BlogImage', blogImageSchema);
