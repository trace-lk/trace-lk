import { isPrivatePath, publicPages } from './src/seo/metadata.js';

const renderOrigin = 'https://eventhub-kyn9.onrender.com';
const securityHeaders = Object.entries({
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'", "script-src 'self'", "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
    "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
    "img-src 'self' data: blob: https:", "media-src 'self' data: blob: https:",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
    "connect-src 'self' https://api.traceprojects.org.lk " + renderOrigin + ' https://res.cloudinary.com',
    "object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'",
  ].join('; '),
});
const cachedImages = new Set(['/home-hero.jpg', '/trace-logo.png', '/trace-spaces-map.jpg']);
const bundledUpload = /^\/uploads\/(?:venues\/)?[\w-]+\.(?:jpe?g|png|webp)$/i;

function secure(response, { pathname: path, hostname }, isApi) {
  // Copy the response directly so separate Set-Cookie fields stay separate.
  const result = new Response(response.body, response);
  const headers = result.headers;
  for (const [key, value] of securityHeaders) {
    if (!headers.has(key)) headers.set(key, value);
  }
  if (path.startsWith('/uploads/')) {
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  }
  const privatePage = isPrivatePath(path);
  if (privatePage || hostname.endsWith('.workers.dev')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  if (isApi || privatePage || headers.has('Set-Cookie') || response.status >= 400) {
    headers.set('Cache-Control', 'private, no-store');
  } else if (path.startsWith('/assets/')) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (cachedImages.has(path)) {
    headers.set('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
  } else if (path === '/index.html') {
    headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  }
  return result;
}

async function proxy(request, url, assets) {
  const target = new URL(renderOrigin);
  target.pathname = url.pathname;
  target.search = url.search;
  const outgoing = new Request(target, request);
  for (const header of ['host', 'forwarded', 'x-forwarded-for', 'x-forwarded-host',
    'x-forwarded-proto', 'x-real-ip', 'cf-connecting-ip', 'true-client-ip']) {
    outgoing.headers.delete(header);
  }
  // Never follow redirects with session credentials or a streamed request body.
  const upstream = await fetch(outgoing, { redirect: 'manual', cache: 'no-store' });
  if (upstream.status === 404 && bundledUpload.test(url.pathname) &&
      (request.method === 'GET' || request.method === 'HEAD')) {
    const local = await assets.fetch(request);
    if (local.ok || local.status === 304) return local;
  }
  return upstream;
}

async function frontend(request, url, assets) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const page = url.pathname.replace(/\/+$/, '') || '/';
  if (page !== '/' && publicPages.has(page)) {
    url.pathname = '/seo' + page + '.html';
  } else if (page === '/') {
    url.pathname = '/index.html';
  }
  const asset = await assets.fetch(new Request(url, request));
  if (asset.status !== 404 || /\.[^/]+$/.test(page) || page.startsWith('/assets/')) return asset;
  url.pathname = '/index.html';
  return assets.fetch(new Request(url, request));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const isApi = /^\/api(?:\/|$)/.test(path);
    const remote = isApi || /^\/uploads(?:\/|$)/.test(path);
    try {
      const response = remote
        ? await proxy(request, url, env.ASSETS)
        : await frontend(request, new URL(url), env.ASSETS);
      return secure(response, url, isApi);
    } catch {
      console.error(remote ? 'Render request failed' : 'Static asset request failed');
      return secure(Response.json({ success: false, message: 'Service temporarily unavailable' },
        { status: remote ? 502 : 503 }), url, isApi);
    }
  },
};
