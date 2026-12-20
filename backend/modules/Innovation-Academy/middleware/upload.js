import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import logger from '../../../common/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads folder exists inside backend/uploads (matching app.js static mount)
const uploadDir = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.resolve(__dirname, '../../../uploads');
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
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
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

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter,
});

