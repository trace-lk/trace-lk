export const BLOG_CATEGORIES = ['All', 'Delegation Visit', 'Visit', 'Events', 'Session', 'Technology', 'News', 'Innovation', 'Community'];

// The API puts pinned articles first. Compare the local publication fields
// before using creation time to break ties between visits.
function publicationKey(blog) {
  const day = String(blog.publishedDate || '').slice(0, 10);
  const time = String(blog.publishedTime || '00:00').padStart(5, '0');
  return `${day}T${time}|${blog.createdAt || ''}`;
}

export function newestFirst(a, b) {
  return publicationKey(b).localeCompare(publicationKey(a));
}

export function latestVisit(blogs) {
  return blogs.filter(blog => blog.isPublished !== false &&
    (blog.category === 'Visit' || blog.category === 'Delegation Visit'))
    .sort(newestFirst)[0];
}

// The former CMS media route no longer exists. Only use verified photos
// from the same event for those exact retired links, never for new uploads.
const legacyPhotos = new Map([
  ['GV_1-1.jpg', new URL('../../Home/assets/germany-visit.jpg', import.meta.url).href],
  ['WhatsApp Image 2026-10-21 at 14.19.08.jpg', '/uploads/event-gallery-6ab0ea12f6bd124e043de0dc-0-1792467145220-86910.jpg'],
  ['WhatsApp Image 2026-10-08 at 13.50.09.jpg', '/uploads/event-gallery-6aa266dd2e3f2695c1294832-2-1792467145207-71930.jpg'],
  ['WhatsApp Image 2026-08-21 at 12.42.35 (1).jpg', '/uploads/file-1792478102195-849451272.jpg'],
]);

function recoveredPhoto(src) {
  const legacy = src.match(/^https?:\/\/(?:www\.)?tracesrilanka\.lk\/api\/media\/file\/([^?#]+)(?:[?#].*)?$/i);
  if (!legacy) return '';
  try {
    return legacyPhotos.get(decodeURIComponent(legacy[1])) || '';
  } catch {
    return '';
  }
}

export function blogPhotoUrl(value, apiBase = import.meta.env?.VITE_API_BASE_URL) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const src = value.trim();
  // Uploaded media lives on the API host. Public site assets stay on the frontend.
  const base = (apiBase || '').trim().replace(/\/+$/, '');
  if (src.startsWith('/api/blogs/images/')) return base + src;
  if (/^\/?uploads\//.test(src)) return `${base}/${src.replace(/^\//, '')}`;
  return src;
}

export function availableBlogPhotos(images, failed = []) {
  if (!Array.isArray(images)) return [];
  const urls = images.map(image => blogPhotoUrl(image)).filter(Boolean);
  const working = urls.filter(url => !failed.includes(url));
  if (working.length) return [...new Set(working)];
  // Prefer every original gallery URL over an alternative event photo.
  return urls.map(recoveredPhoto).filter(url => url && !failed.includes(url));
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatBlogDate(dateStr) {
  if (!dateStr) return '';
  const match = String(dateStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = match[1];
    const monthIdx = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${MONTH_NAMES[monthIdx]} ${day}, ${year}`;
    }
  }
  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    return `${MONTH_NAMES[parsed.getMonth()]} ${parsed.getDate()}, ${parsed.getFullYear()}`;
  }
  return String(dateStr);
}

export function formatBlogTime(timeStr) {
  if (!timeStr) return '';
  const clean = String(timeStr).trim();
  const match = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return clean;
  let hours = parseInt(match[1], 10);
  const mins = match[2];
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${mins} ${suffix}`;
}

export function formatBlogCategory({ category }) {
  return category || 'Visit';
}

export function articleHref(blog) {
  return '/blog/' + encodeURIComponent(blog.slug || blog._id);
}
