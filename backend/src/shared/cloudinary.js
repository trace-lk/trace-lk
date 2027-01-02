// Validate before loading the SDK, which automatically reads CLOUDINARY_URL.
const credentials = process.env.CLOUDINARY_URL?.match(
  /^cloudinary:\/\/([0-9]{1,32}):([A-Za-z0-9_-]{1,256})@([a-zA-Z0-9_-]{1,128})\/?$/
);
if (process.env.CLOUDINARY_URL && !credentials) {
  throw new Error('Invalid CLOUDINARY_URL. Check the API key, secret and cloud name.');
}
const cloudinaryModule = require('cloudinary');
const cloudinary = cloudinaryModule.v2;
const multerCloudinary = require('multer-storage-cloudinary');
const multer = require('multer');
const { checkedStorage } = require('./validation/media');
const path = require('path');
const fs = require('fs');
const logger = require('./logger');

const { eventUploads: backendUploadDir } = require('./storage');
try {
  fs.mkdirSync(backendUploadDir, { recursive: true });
} catch (e) {}

// Configure Cloudinary SDK
const cloudName = credentials?.[3] ?? process.env.CLOUDINARY_CLOUD_NAME?.trim();
const apiKey = credentials?.[1] ?? process.env.CLOUDINARY_API_KEY?.trim();
const apiSecret = credentials?.[2] ?? process.env.CLOUDINARY_API_SECRET?.trim();
const isCloudinaryConfigured = Boolean(
  cloudName && /^[a-z0-9_-]{1,128}$/i.test(cloudName) && !/^(root|eventhub|your_cloud_name)$/i.test(cloudName) &&
  apiKey && apiSecret
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    secure: true,
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
} else if (cloudName || apiKey || apiSecret) {
  logger.warn('Cloudinary disabled. Check the cloud name and API credentials for the same product environment. Uploads will use fallback storage.');
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);
const ALLOWED_IMAGE_EXTS = /\.(jpe?g|png|webp|gif|avif)$/i;

const buildUploadParams = (file) => {
  if (file.mimetype.startsWith('video/')) {
    return {
      folder: 'eventhub_uploads/young-innovators',
      resource_type: 'video',
      allowed_formats: ['mp4', 'webm'],
    };
  }
  return {
    folder: 'eventhub_uploads',
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'],
    transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }],
  };
};

// Setup Multer Storage (Cloudinary if valid credentials exist, else fast local static uploads)
let storage;
if (isCloudinaryConfigured) {
  try {
    const StorageClass =
      multerCloudinary.CloudinaryStorage ||
      (multerCloudinary.default && multerCloudinary.default.CloudinaryStorage);

    if (StorageClass) {
      // multer-storage-cloudinary v4+ class API
      storage = new StorageClass({
        cloudinary: cloudinary,
        params: async (req, file) => buildUploadParams(file),
      });
    } else {
      const storageFactory =
        typeof multerCloudinary === 'function'
          ? multerCloudinary
          : multerCloudinary.default;

      if (typeof storageFactory === 'function') {
        // multer-storage-cloudinary v2.x factory API expects root cloudinary module (.v2) and callback params
        storage = storageFactory({
          cloudinary: cloudinaryModule,
          params: (req, file, cb) => cb(null, buildUploadParams(file)),
        });
      }
    }
  } catch {
    logger.error('Failed to initialize Cloudinary storage, falling back to local disk storage');
    storage = null;
  }
}

if (!storage) {
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, backendUploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = require('node:crypto').randomUUID();
      const ext = path.extname(file.originalname) || '.jpg';
      const fname = `${file.fieldname}-${uniqueSuffix}${ext}`;
      cb(null, fname);
    },
  });
}

const imageFileFilter = (req, file, cb) => {
  const mimeOk = Boolean(file.mimetype && ALLOWED_IMAGE_MIMES.has(file.mimetype.toLowerCase()));
  const extOk = Boolean(file.originalname && ALLOWED_IMAGE_EXTS.test(file.originalname));
  if (mimeOk && extOk) {
    return cb(null, true);
  }
  return cb(new Error('Invalid file type. Only image files (JPG, PNG, WebP, GIF, AVIF) up to 10MB are allowed.'));
};

const upload = multer({
  storage: checkedStorage(storage),
  limits: { fileSize: 10 * 1024 * 1024, files: 10, fields: 20, fieldSize: 65536 }, // 10MB max limit for images
  fileFilter: imageFileFilter,
});

const uploadVideo = multer({
  storage: checkedStorage(storage),
  limits: { fileSize: 100 * 1024 * 1024, files: 1, fields: 0 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if ((ext === '.mp4' && file.mimetype === 'video/mp4') ||
        (ext === '.webm' && file.mimetype === 'video/webm')) {
      return cb(null, true);
    }
    cb(new Error('Choose an MP4 or WebM video.'));
  },
});

module.exports = { cloudinary, upload, uploadVideo, isCloudinaryConfigured };

