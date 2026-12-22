import test from 'node:test';
import assert from 'node:assert/strict';
import { availableBlogPhotos, blogPhotoUrl } from './blogData.js';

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
