const mongoose = require('mongoose');
const Blog = require('../model/Blog');
const logger = require('../../../common/logger');

const VALID_CATEGORIES = new Set(Blog.schema.path('category').enumValues);

const createSlug = (title = '') => {
  const base = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
  return `${base || 'blog-post'}-${Date.now().toString(36)}`;
};

const normalizeImages = (images) => {
  if (!Array.isArray(images)) return [];
  return images
    .map((url) => String(url || '').trim())
    .filter(Boolean)
    .slice(0, 4);
};

const normalizeCategory = (category) =>
  VALID_CATEGORIES.has(category) ? category : 'News';

// GET /api/blogs
const getBlogs = async (req, res) => {
  try {
    const { category, search, includeDrafts } = req.query;
    const query = {};

    if (includeDrafts !== 'true') {
      query.isPublished = { $ne: false };
    }

    if (category && category !== 'All' && VALID_CATEGORIES.has(category)) {
      query.category = category;
    }

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const blogs = await Blog.find(query)
      .select(includeDrafts === 'true' ? '' : '-content -createdBy')
      .sort({ featured: -1, publishedDate: -1, publishedTime: -1, createdAt: -1 })
      .lean();

    if (typeof res.setHeader === 'function') {
      if (includeDrafts === 'true') {
        res.setHeader('Cache-Control', 'private, no-store');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      }
    }
    res.json({ success: true, count: blogs.length, data: blogs });
  } catch (error) {
    logger.error({ err: error.message }, 'Error fetching blogs');
    res.status(500).json({ success: false, message: 'Failed to load blog posts' });
  }
};

// GET /api/blogs/:id
const getBlogById = async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const identifier = isObjectId ? { _id: id } : { slug: id };
    const blog = await Blog.findOne({ ...identifier, isPublished: { $ne: false } }).select('-createdBy').lean();

    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog post not found' });
    }

    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    }
    res.json({ success: true, data: blog });
  } catch (error) {
    logger.error({ err: error.message }, 'Error fetching blog post');
    res.status(500).json({ success: false, message: 'Failed to load blog post' });
  }
};

// Validate the final document so a partial edit cannot publish an incomplete draft.
async function saveBlog(req, res, blog) {
  const creating = blog.isNew;
  const { category, images, featured, isPublished, showOnHome } = req.body;
  const wasFeatured = !creating && blog.featured;
  for (const field of ['title', 'description', 'content', 'author', 'publishedDate', 'publishedTime', 'location', 'sourceUrl']) {
    if (req.body[field] !== undefined) {
      if (typeof req.body[field] !== 'string') {
        return res.status(400).json({ success: false, message: `Invalid ${field}` });
      }
      blog[field] = req.body[field].trim();
    }
  }
  if (!blog.title) return res.status(400).json({ success: false, message: 'Blog title is required' });
  if ([featured, isPublished, showOnHome].some(value => value !== undefined && typeof value !== 'boolean')) {
    return res.status(400).json({ success: false, message: 'Invalid publication settings' });
  }
  if (creating) {
    blog.slug = createSlug(blog.title);
    blog.createdBy = req.user?.name || req.user?.email || 'TRACE Admin';
  }
  if (category !== undefined) blog.category = normalizeCategory(category);
  if (images !== undefined) blog.images = normalizeImages(images);
  if (isPublished !== undefined) blog.isPublished = isPublished;
  if (showOnHome !== undefined) blog.showOnHome = showOnHome;
  if (featured !== undefined) blog.featured = featured;
  if (!blog.isPublished) blog.featured = false;

  try {
    await blog.save();
  } catch (error) {
    if (error.name !== 'ValidationError') throw error;
    return res.status(400).json({ success: false, message: Object.values(error.errors)[0].message });
  }
  if (blog.featured && !wasFeatured) {
    await Blog.updateMany({ _id: { $ne: blog._id }, featured: true }, { $set: { featured: false } });
  }

  return res.status(creating ? 201 : 200).json({
    success: true,
    message: blog.isPublished ? 'Article published' : 'Draft saved',
    data: blog,
  });
}

const createBlog = async (req, res) => {
  try {
    return await saveBlog(req, res, new Blog());
  } catch (error) {
    logger.error({ err: error.message }, 'Error creating blog post');
    return res.status(500).json({ success: false, message: 'Failed to create blog post' });
  }
};

const updateBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ success: false, message: 'Blog post not found' });
    return await saveBlog(req, res, blog);
  } catch (error) {
    logger.error({ err: error.message }, 'Error updating blog post');
    return res.status(500).json({ success: false, message: 'Failed to update blog post' });
  }
};

// DELETE /api/blogs/:id
const deleteBlog = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Blog.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Blog post not found' });
    }

    res.json({ success: true, message: 'Blog post deleted successfully' });
  } catch (error) {
    logger.error({ err: error.message }, 'Error deleting blog post');
    res.status(500).json({ success: false, message: 'Failed to delete blog post' });
  }
};

module.exports = {
  getBlogs,
  getBlogById,
  createBlog,
  updateBlog,
  deleteBlog,
};

