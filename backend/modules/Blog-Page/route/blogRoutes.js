const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const {
  getBlogs,
  getBlogById,
  createBlog,
  updateBlog,
  deleteBlog,
} = require('../controllers/blogController');
const { protect, authorize } = require('../../../common/middleware/authMiddleware');
const { uploadBlogImage, getBlogImage } = require('../controllers/blogImageController');

const adminAccess = authorize('admin', 'super_admin', 'branch_admin');
const imageLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  keyGenerator: req => String(req.user._id),
  message: { success: false, message: 'Please wait a minute before uploading more photos.' },
});

// Visibility can change at any time, including for a previously public article.
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.get('/', (req, res, next) => {
  if (req.query.includeDrafts !== 'true') return next();

  res.set('Cache-Control', 'private, no-store');
  return protect(req, res, () => adminAccess(req, res, next));
}, getBlogs);
router.post('/images', protect, adminAccess, imageLimit, uploadBlogImage);
router.get('/images/:id', getBlogImage);
router.get('/:id', getBlogById);
router.post('/', protect, adminAccess, createBlog);
router.put('/:id', protect, adminAccess, updateBlog);
router.delete('/:id', protect, adminAccess, deleteBlog);

module.exports = router;

