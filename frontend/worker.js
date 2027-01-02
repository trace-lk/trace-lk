import vercel from './vercel.json' with { type: 'json' };
import { isPrivatePath, publicPages } from './src/seo/metadata.js';

const renderOrigin = 'https://eventhub-kyn9.onrender.com';
const securityHeaders = vercel.headers.find(rule => rule.source === '/(.*)').headers;
const cacheRules = new Map(vercel.headers.flatMap(rule => rule.headers
  .filter(header => header.key === 'Cache-Control')
  .map(header => [rule.source, header.value])));
const bundledUpload = /^\/uploads\/(?:venues\/)?[\w-]+\.(?:jpe?g|png|webp)$/i;

function secure(response, { pathname: path, hostname }, isApi) {
  // Copy the response directly so separate Set-Cookie fields stay separate.
  const result = new Response(response.body, response);
  const headers = result.headers;
  for (const { key, value } of securityHeaders) {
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
  } else {
    const rule = path.startsWith('/assets/') ? '/assets/(.*)' : path;
    const policy = cacheRules.get(rule);
    if (policy) headers.set('Cache-Control', policy);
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
