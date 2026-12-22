const multer = require('multer');
const { extname } = require('node:path');
const storage = require('../../../common/cloudinary');
const logger = require('../../../common/logger');
const BlogImage = require('../model/BlogImage');

const receiveImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 },
}).single('file');

function imageType({ buffer, mimetype, originalname }) {
  const ext = extname(originalname).toLowerCase().slice(1);
  const format = ext === 'jpg' ? 'jpeg' : ext;
  const mime = mimetype === 'image/jpg' ? 'image/jpeg' : mimetype;
  if (mime !== 'image/' + format || buffer.length < 16) return null;
  const matches = {
    jpeg: buffer.subarray(0, 3).toString('hex') === 'ffd8ff',
    png: buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    gif: /^GIF8[79]a$/.test(buffer.toString('latin1', 0, 6)),
    webp: buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP',
    avif: /^ftypavi[fs]$/.test(buffer.toString('latin1', 4, 12)),
  };
  return matches[format] === true ? mime : null;
}

async function storeImage(bytes, mime) {
  if (storage.isCloudinaryConfigured) {
    try {
      const result = await new Promise((resolve, reject) => {
        const stream = storage.cloudinary.uploader.upload_stream({
          folder: 'eventhub_uploads/blog',
          resource_type: 'image',
          transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }],
        }, (err, data) => err ? reject(err) : resolve(data));
        stream.on('error', reject);
        stream.end(bytes);
      });
      return result.secure_url;
    } catch (error) {
      if (!/invalid cloud_name\b/i.test(error?.message)) throw error;
      logger.warn('Invalid Cloudinary account configuration. Saving blog image in MongoDB.');
    }
  }

  // Deployment disks can be temporary. Use the same persistent database as the article.
  const image = await BlogImage.create({ bytes, mime });
  return '/api/blogs/images/' + image._id;
}

function uploadBlogImage(req, res) {
  receiveImage(req, res, async (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'Choose a photo smaller than 10 MB.' });
    }
    const mime = !err && req.file && imageType(req.file);
    if (!mime) {
      return res.status(400).json({ success: false, message: 'Choose a valid JPG, PNG, WebP, GIF or AVIF photo.' });
    }
    try {
      const url = await storeImage(req.file.buffer, mime);
      return res.status(201).json({ success: true, data: { url } });
    } catch {
      logger.error('Blog image storage failed');
      return res.status(503).json({ success: false, message: 'Could not save this photo. Try uploading it again.' });
    }
  });
}

async function getBlogImage(req, res) {
  const { id } = req.params;
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id)) {
    return res.sendStatus(404);
  }
  try {
    const image = await BlogImage.findById(id);
    if (!image) return res.sendStatus(404);
    return res.set({
      'Content-Type': image.mime,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'public, max-age=604800, immutable',
    }).send(Buffer.from(image.bytes));
  } catch {
    logger.error('Blog image lookup failed');
    return res.sendStatus(503);
  }
}

module.exports = { uploadBlogImage, getBlogImage };
