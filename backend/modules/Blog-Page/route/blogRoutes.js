const express = require('express');
const router = express.Router();
const {
  getBlogs,
  getBlogById,
  createBlog,
  updateBlog,
  deleteBlog,
} = require('../controllers/blogController');
const { protect, authorize } = require('../../../common/middleware/authMiddleware');

const adminAccess = authorize('admin', 'super_admin', 'branch_admin');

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
router.get('/:id', getBlogById);
router.post('/', protect, adminAccess, createBlog);
router.put('/:id', protect, adminAccess, updateBlog);
router.delete('/:id', protect, adminAccess, deleteBlog);

module.exports = router;

