import express from 'express';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import { upload } from '../middleware/upload.js';
import { protect, adminOnly } from '../middleware/auth.js';
import logger from '../../../common/logger.js';

const router = express.Router();
const inlineImageLimit = 2 * 1024 * 1024;

const getCloudinaryConfig = () => ({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const isCloudinaryConfigured = () => {
  const { cloud_name, api_key, api_secret } = getCloudinaryConfig();
  return Boolean(
    cloud_name &&
      cloud_name !== 'Root' &&
      cloud_name !== 'eventhub' &&
      api_key &&
      api_secret
  );
};

const handleImageUpload = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      logger.error({ err: err.message }, '[Academy Multer Upload Error]');
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Image too large. Maximum supported image size is 10MB.'
          : err.message || 'Image upload error';
      return res.status(400).json({ success: false, message });
    }
    return next();
  });
};

router.post('/', protect, adminOnly, handleImageUpload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded or invalid file type',
    });
  }

  // If Cloudinary is configured, upload to Cloudinary Cloud CDN
  if (isCloudinaryConfigured()) {
    try {
      cloudinary.config(getCloudinaryConfig());

      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: 'trace_innovation_academy',
        resource_type: 'auto',
        transformation: [{ width: 1200, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      });

      // Remove temporary local file
      try {
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
      } catch (cleanupErr) { }

      return res.status(200).json({
        success: true,
        url: result.secure_url,
        filename: result.public_id,
        format: result.format,
        message: 'Image uploaded to Cloudinary successfully',
      });
    } catch (cloudErr) {
      logger.warn({ err: cloudErr.message }, '[Cloudinary Upload Warning] Fallback to local storage');
    }
  }

  // Program covers may be saved from local admin to a database shared by the public site.
  const isProgramCover = req.query.purpose === 'program-cover';
  if (isProgramCover || process.env.VERCEL || process.env.RENDER) {
    try {
      const fileBuffer = fs.readFileSync(req.file.path);
      if (fileBuffer.length <= inlineImageLimit) {
        const mimeType = req.file.mimetype || 'image/jpeg';
        const dataUrl = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
        try {
          if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
          }
        } catch (cleanupErr) { }

        return res.status(200).json({
          success: true,
          url: dataUrl,
          filename: req.file.filename,
          message: 'Image uploaded successfully',
        });
      }
    } catch (readErr) {
      logger.warn({ err: readErr.message }, '[Upload Fallback Warning] Could not inline file');
    }
  }

  if (isProgramCover) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    const tooLarge = req.file.size > inlineImageLimit;
    return res.status(tooLarge ? 413 : 503).json({
      success: false,
      message: tooLarge
        ? 'The image service is unavailable. Use a cover image of 2 MB or less and try again.'
        : 'Could not save the program cover. Please try again.',
    });
  }

  // Fallback to local uploads storage
  const fileUrl = `/uploads/academy/${req.file.filename}`;
  res.status(200).json({
    success: true,
    url: fileUrl,
    filename: req.file.filename,
    message: 'Image uploaded successfully',
  });
});

export default router;

