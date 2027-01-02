import { publicPages, SITE_ORIGIN, isPrivatePath } from './metadata.js';
import { readFileSync } from 'node:fs';
import { seoPages } from '../../scripts/seoPages.js';
import assert from 'node:assert/strict';
import test from 'node:test';

test('sitemap and hosting routes match the public page registry', () => {
  const sitemap = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8');
  const generated = new Set();
  seoPages().generateBundle.call({ emitFile: asset => generated.add(asset.fileName) },
    {}, { 'index.html': { source: readFileSync(new URL('../../index.html', import.meta.url), 'utf8') } });
  const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1]);
  assert.deepEqual(urls, Array.from(publicPages.keys(), path => SITE_ORIGIN + path));
  for (const [path, page] of publicPages) {
    assert.ok(page.title && page.description);
    assert.equal(isPrivatePath(path), false);
    if (path !== '/') assert.ok(generated.has('seo' + path + '.html'));
  }
});

test('account and admin routes stay outside the public metadata registry', () => {
  for (const path of ['/trace-expert-city-admin/events', '/Trace_ExpertCity_admin/events', '/events/profile', '/events/my-events',
    '/innovation-academy/participant/programs', '/innovation-academy/login', '/admin']) {
    assert.ok(isPrivatePath(path));
    assert.equal(publicPages.has(path), false);
  }
  assert.equal(isPrivatePath('/events/calendar'), false);
});
