'use strict';
const multer = require('multer');
const { checkedStorage } = require('../../../shared/validation/media');
const path = require('path');
const fs = require('fs');
const logger = require('../../../shared/logger.js');

const { academyUploads: uploadDir } = require('../../../shared/storage');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (fsErr) {
  logger.warn({ err: fsErr.message }, '[FS Notice] Uploads directory skipped');
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};
const ALLOWED_IMAGE_EXTS = /\.(jpe?g|png|webp|gif|avif|jfif)$/i;

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const mimetype = String(file.mimetype || '').toLowerCase();
    const safeExt = MIME_TO_EXT[mimetype] || '.jpg';
    const uniqueSuffix = require('node:crypto').randomUUID();
    cb(null, `${file.fieldname}-${uniqueSuffix}${safeExt}`);
  },
});

const fileFilter = (req, file, cb) => {
  const mimetype = String(file.mimetype || '').toLowerCase();
  const originalname = String(file.originalname || '');
  const mimeOk = Object.prototype.hasOwnProperty.call(MIME_TO_EXT, mimetype);
  const extOk = ALLOWED_IMAGE_EXTS.test(path.extname(originalname));

  if (mimeOk && extOk) {
    return cb(null, true);
  }
  cb(new Error('Only raster image files (JPG, PNG, WEBP, GIF, AVIF) up to 10MB are allowed.'));
};

const upload = multer({
  storage: checkedStorage(storage),
  limits: { fileSize: 10 * 1024 * 1024, files: 10, fields: 20, fieldSize: 65536 }, // 10MB limit
  fileFilter,
});

module.exports = { upload };
