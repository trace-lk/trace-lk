'use strict';
const express = require('express');
const storage = require('../../../shared/cloudinary.js');
const fs = require('fs');
const { upload } = require('../middleware/upload.js');
const { protect, adminOnly } = require('../middleware/auth.js');
const logger = require('../../../shared/logger.js');

const router = express.Router();
const inlineImageLimit = 2 * 1024 * 1024;

const handleImageUpload = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      logger.error({ err: err.message }, '[Academy Multer Upload Error]');
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Image too large. Maximum supported image size is 10MB.'
          : 'Invalid image or upload failed.';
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
  if (storage.isCloudinaryConfigured) {
    try {
      const result = await storage.cloudinary.uploader.upload(req.file.path, {
        folder: 'trace_innovation_academy',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'],
        transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }],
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
    } catch {
      logger.warn('[Cloudinary Upload Warning] Fallback to local storage');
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

module.exports = router;

