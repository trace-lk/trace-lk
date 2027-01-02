const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80';

const getApiOrigin = () => {
  const base = import.meta.env.VITE_API_BASE_URL;
  if (base && (base.startsWith('http://') || base.startsWith('https://'))) {
    try {
      return new URL(base).origin;
    } catch {
      return '';
    }
  }
  return '';
};

/**
 * Formats image URL to ensure compatibility across cloud CDN and backend
 */
export function formatImageUrl(url, width = 900) {
  if (!url) return DEFAULT_FALLBACK_IMAGE;

  // Cloudinary auto WebP/AVIF format & quality
  if (url.includes('cloudinary.com') && url.includes('/upload/') && !url.includes('/f_auto,q_auto')) {
    return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
  }

  // Fully-qualified URLs (Cloudinary, Unsplash, HTTPS external)
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }

  // Relative /uploads path: Route through /uploads/academy proxy (avoids colliding with EventHub /uploads)
  const normalizedPath = url.startsWith('/uploads/academy')
    ? url
    : url.startsWith('/uploads')
      ? url.replace(/^\/uploads/, '/uploads/academy')
      : url;

  if (normalizedPath.startsWith('/uploads/academy')) {
    const origin = getApiOrigin();
    return origin ? `${origin}${normalizedPath}` : normalizedPath;
  }

  return normalizedPath;
}

// Clear the error handler before loading the fallback to prevent a retry loop.
export function handleImageError(e, fallbackUrl = '') {
  if (!e || !e.target) return;
  e.target.onerror = null;
  e.target.src = fallbackUrl || DEFAULT_FALLBACK_IMAGE;
}
