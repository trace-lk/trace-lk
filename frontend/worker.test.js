import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import worker from './worker.js';
import { publicPages, SITE_ORIGIN } from './src/seo/metadata.js';

const site = 'https://www.tracesrilanka.lk';
const workerOrigin = 'https://trace-lk.example.workers.dev';
const render = 'https://eventhub-kyn9.onrender.com';
const assets = {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    const exists = ['/index.html', '/assets/app.js', '/uploads/venues/photo.png',
      '/home-hero.jpg', '/trace-logo.png', '/trace-spaces-map.jpg'].includes(path)
      || path.startsWith('/seo/');
    return new Response(exists ? path : null, { status: exists ? 200 : 404 });
  },
};
const visit = (path, init) => worker.fetch(new Request(site + path, init), { ASSETS: assets });

test('workers.dev deployment leaves custom domains and public metadata alone', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const config = JSON.parse(read('./wrangler.jsonc'));
  assert.equal(SITE_ORIGIN, site);
  assert.equal(config.routes, undefined);
  assert.equal(config.route, undefined);
  assert.equal(config.workers_dev, true);
  assert.equal(config.preview_urls, false);
  assert.ok(read('./public/robots.txt').includes('Sitemap: ' + site + '/sitemap.xml'));
  assert.ok(read('./index.html').includes('rel="canonical" href="' + site + '/"'));
});

test('workers.dev forwards health checks to Render and keeps test pages out of search', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok' }));
  const get = path => worker.fetch(new Request(workerOrigin + path), { ASSETS: assets });
  const health = await get('/api/health');
  assert.equal(upstream.mock.calls[0].arguments[0].url, render + '/api/health');
  assert.deepEqual(await health.json(), { status: 'ok' });
  assert.equal((await get('/projects')).headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal((await visit('/projects')).headers.has('x-robots-tag'), false);
});

test('public metadata routes, SPA navigation and static files retain security headers', async () => {
  for (const path of publicPages.keys()) {
    const response = await visit(path + '?ref=nav');
    assert.equal(await response.text(), path === '/' ? '/index.html' : '/seo' + path + '.html');
    assert.equal(response.headers.get('strict-transport-security'), 'max-age=63072000; includeSubDomains; preload');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(response.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
    assert.match(response.headers.get('content-security-policy'), /object-src 'none'; base-uri 'self'; frame-ancestors 'self'/);
  }
  assert.equal(await (await visit('/events/calendar/')).text(), '/seo/events/calendar.html');
  assert.equal(await (await visit('/projects/unicorn')).text(), '/index.html');
  for (const path of ['/admin', '/Trace_ExpertCity_admin/blog', '/participant', '/trace-expert-city-admin']) {
    const response = await visit(path);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.match(response.headers.get('cache-control'), /no-store/);
  }
  assert.match((await visit('/assets/app.js')).headers.get('cache-control'), /immutable/);
  assert.match((await visit('/index.html')).headers.get('cache-control'), /no-store/);
  for (const path of ['/home-hero.jpg', '/trace-logo.png', '/trace-spaces-map.jpg']) {
    assert.equal((await visit(path)).headers.get('cache-control'), 'public, max-age=2592000, stale-while-revalidate=86400');
  }
  assert.equal((await visit('/assets/missing.js')).status, 404);
  assert.equal((await visit('/about', { method: 'POST' })).status, 405);
});

test('Render receives the original body, query, cookies and browser origin only on proxy paths', async t => {
  const cookies = ['access=a; HttpOnly; Secure; Path=/api', 'refresh=b; HttpOnly; Secure; Path=/api'];
  const upstream = t.mock.method(globalThis, 'fetch', async () => {
    const response = Response.json({ success: true });
    for (const cookie of cookies) response.headers.append('Set-Cookie', cookie);
    return response;
  });
  const path = '/api/academy/auth/login?return=%2Fabout';
  const response = await worker.fetch(new Request(workerOrigin + path, {
    method: 'POST', body: 'sample',
    headers: { Origin: workerOrigin, Cookie: 'access=a', 'X-Forwarded-For': '192.0.2.10' },
  }), { ASSETS: assets });
  const [request, options] = upstream.mock.calls[0].arguments;
  assert.equal(request.url, render + path);
  assert.equal(request.method, 'POST');
  assert.equal(await request.text(), 'sample');
  assert.equal(request.headers.get('origin'), workerOrigin);
  assert.equal(request.headers.get('cookie'), 'access=a');
  assert.equal(request.headers.has('x-forwarded-for'), false);
  assert.equal(options.redirect, 'manual');
  assert.equal(options.cache, 'no-store');
  assert.deepEqual(response.headers.getSetCookie(), cookies);
  assert.match(response.headers.get('cache-control'), /no-store/);
  await visit('/apiary');
  await visit('/uploads-other');
  assert.equal(upstream.mock.callCount(), 1);
});

test('upload responses stay sandboxed and only missing legacy images use bundled media', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('stored'));
  const path = '/uploads/venues/photo.png';
  const image = await visit(path);
  assert.equal(upstream.mock.calls[0].arguments[0].url, render + path);
  assert.equal(await image.text(), 'stored');
  assert.match(image.headers.get('content-security-policy'), /sandbox/);
  upstream.mock.mockImplementation(async () => new Response(null, { status: 403 }));
  assert.equal((await visit(path)).status, 403);
  upstream.mock.mockImplementation(async () => new Response(null, { status: 404 }));
  assert.equal(await (await visit(path)).text(), path);
  assert.equal((await visit('/uploads/missing.png')).status, 404);
  assert.equal((await visit('/api/missing')).status, 404);
});

test('connection failures return a generic non-cacheable error and never serve the SPA', async t => {
  const log = t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('internal detail'); });
  const response = await visit('/api/health');
  assert.equal(response.status, 502);
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.doesNotMatch(await response.text(), /internal detail/);
  assert.doesNotMatch(log.mock.calls[0].arguments.join(' '), /internal detail/);
});
