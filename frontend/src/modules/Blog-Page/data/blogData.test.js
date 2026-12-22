import test from 'node:test';
import assert from 'node:assert/strict';
import { availableBlogPhotos, blogPhotoUrl, latestVisit } from './blogData.js';

test('latest visit takes priority over pins, skips drafts and preserves grid order', () => {
  const pinned = { category: 'Delegation Visit', publishedDate: '2026-11-11', featured: true };
  const latest = { category: 'Visit', publishedDate: '2026-12-17' };
  const news = { category: 'News', publishedDate: '2026-12-18' };
  const draft = { ...latest, isPublished: false, publishedDate: '2026-12-19' };
  const articles = Object.freeze([pinned, news, draft, latest]);
  assert.equal(latestVisit(articles), latest);
  assert.equal(latestVisit([news, draft]), undefined);
  assert.equal(latestVisit([]), undefined);
});

test('both visit categories use publication time and then creation time on the same day', () => {
  const visit = { category: 'Visit', publishedDate: '2026-12-17', publishedTime: '9:30' };
  const early = { ...visit, publishedTime: '' };
  const later = { ...visit, category: 'Delegation Visit', publishedTime: '10:00', createdAt: '2026-12-17T07:00:00Z' };
  const newest = { ...later, createdAt: '2026-12-17T08:00:00Z' };
  assert.equal(latestVisit([early, visit]), visit);
  assert.equal(latestVisit([early, visit, later, newest]), newest);
});

const retired = 'https://tracesrilanka.lk/api/media/file/GV_1-1.jpg';

test('the database cover and gallery take priority over a recovered event photo', () => {
  const gallery = [retired, ' /photo.jpg ', '/photo.jpg', null, ''];
  assert.deepEqual(availableBlogPhotos(gallery), [retired, '/photo.jpg']);
  assert.deepEqual(availableBlogPhotos(gallery, [retired]), ['/photo.jpg']);
  const [replacement] = availableBlogPhotos(gallery, [retired, '/photo.jpg']);
  assert.match(replacement, /germany-visit\.jpg$/);
  assert.deepEqual(availableBlogPhotos(gallery, [retired, '/photo.jpg', replacement]), []);
});

test('missing photos never fall back to a different article or a site banner', () => {
  const other = 'https://example.org/api/media/file/GV_1-1.jpg';
  assert.deepEqual(availableBlogPhotos([other], [other]), []);
  assert.deepEqual(availableBlogPhotos(undefined), []);
  assert.deepEqual(availableBlogPhotos(['bad.jpg'], ['bad.jpg']), []);
});

test('only uploaded media and stored blog images use the configured API origin', () => {
  const origin = 'https://api.example.org/';
  assert.equal(blogPhotoUrl('uploads/photo.jpg', origin), origin + 'uploads/photo.jpg');
  assert.equal(blogPhotoUrl('/uploads/photo.jpg', origin), origin + 'uploads/photo.jpg');
  assert.equal(blogPhotoUrl('/uploads/photo.jpg', ''), '/uploads/photo.jpg');
  assert.equal(blogPhotoUrl('/api/blogs/images/abc', origin), origin + 'api/blogs/images/abc');
  assert.equal(blogPhotoUrl('/api/blogs/images/abc', ''), '/api/blogs/images/abc');
  assert.equal(blogPhotoUrl('/public-photo.jpg', origin), '/public-photo.jpg');
  assert.equal(blogPhotoUrl('https://cdn.example.org/photo.jpg', origin), 'https://cdn.example.org/photo.jpg');
});
