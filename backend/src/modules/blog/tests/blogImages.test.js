const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { Writable } = require('node:stream');
const express = require('express');

process.env.JWT_SECRET = randomUUID();
delete process.env.CLOUDINARY_URL;
process.env.CLOUDINARY_CLOUD_NAME = ' RoOt ';
process.env.CLOUDINARY_API_KEY = randomUUID();
process.env.CLOUDINARY_API_SECRET = randomUUID();
const storage = require('../../../shared/cloudinary');
const { device } = require('../../events/tests/sessionFixture');
const User = require('../../events/models/User');
const BlogImage = require('../models/BlogImage');
const Blog = require('../models/Blog');
const router = require('../routes/blogRoutes');

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

async function setup(t) {
  const app = express();
  app.use(express.json());
  app.use('/api/blogs', router);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  t.mock.method(User, 'findById', id => ({
    select() { return this; },
    async maxTimeMS() { return { _id: id, role: id }; },
  }));
  const headers = async role => ({ Authorization: 'Bearer ' + await device(role, role) });
  const upload = async (bytes = png, role = 'admin', name = 'cover.png') => {
    const body = new FormData();
    body.append('file', new Blob([bytes], { type: 'image/png' }), name);
    return fetch(origin + '/api/blogs/images', { method: 'POST', headers: role ? await headers(role) : {}, body });
  };
  return { origin, upload, headers };
}

test('Root skips Cloudinary and all four photos survive a published article update in order', async t => {
  assert.equal(storage.isCloudinaryConfigured, false);
  const cloud = t.mock.method(storage.cloudinary.uploader, 'upload_stream', () => assert.fail('Unexpected cloud upload'));
  const { origin, upload, headers } = await setup(t);
  const saved = new Map();
  t.mock.method(BlogImage, 'create', async data => {
    const photo = new BlogImage(data);
    await photo.validate();
    saved.set(photo.id, photo);
    return photo;
  });
  t.mock.method(BlogImage, 'findById', async id => saved.get(id));
  const urls = [];
  for (let index = 0; index < 4; index++) {
    const result = await upload(png, 'admin', 'photo-' + index + '.png');
    assert.equal(result.status, 201);
    urls.push((await result.json()).data.url);
  }
  assert.equal(new Set(urls).size, 4);
  assert.equal(cloud.mock.callCount(), 0);
  const image = await fetch(origin + urls[0]);
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.equal(image.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);

  const article = Blog.hydrate({
    _id: new Blog()._id, title: 'Original', slug: 'original', publishedDate: '2026-10-04',
    images: ['/uploads/old.jpg'], description: 'Summary', content: 'Body', isPublished: true,
  });
  t.mock.method(Blog, 'findById', async () => article);
  t.mock.method(Blog.prototype, 'save', async function () { await this.validate(); });
  const update = await fetch(origin + '/api/blogs/' + article.id, {
    method: 'PUT', headers: { ...await headers('admin'), 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Updated', images: urls }),
  });
  assert.equal(update.status, 200);
  assert.equal(article.title, 'Updated');
  assert.deepEqual([...article.images], urls);
  assert.equal(article.slug, 'original');
  assert.equal(article.isPublished, true);
  t.mock.method(Blog, 'findOne', () => ({ select() { return this; }, async lean() { return article; } }));
  const read = await fetch(origin + '/api/blogs/original');
  assert.equal(read.headers.get('cache-control'), 'no-store');
  const { data } = await read.json();
  assert.equal(data.title, 'Updated');
  assert.deepEqual(data.images, urls);
});

test('blog upload rejects unauthorized, forged and oversized files before storage', async t => {
  const { upload, origin } = await setup(t);
  const store = t.mock.method(BlogImage, 'create', () => assert.fail('Unexpected write'));
  assert.equal((await upload(png, '')).status, 401);
  assert.equal((await upload(png, 'user')).status, 403);
  assert.equal((await upload(Buffer.from('<script>alert(1)</script>'))).status, 400);
  assert.equal((await upload(png, 'admin', 'cover.html')).status, 400);
  assert.equal((await upload(Buffer.alloc(10 * 1024 * 1024 + 1))).status, 413);
  assert.equal((await fetch(origin + '/api/blogs/images/invalid')).status, 404);
  assert.equal(store.mock.callCount(), 0);
});

test('database failure does not return a broken URL or expose storage details', async t => {
  const { upload } = await setup(t);
  t.mock.method(BlogImage, 'create', async () => { throw new Error('private details'); });
  const response = await upload();
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /private details|cloud_name/i);
});

test('a provider rejection for Invalid cloud_name Root falls back to MongoDB', async t => {
  const { upload } = await setup(t);
  storage.isCloudinaryConfigured = true;
  t.after(() => { storage.isCloudinaryConfigured = false; });
  t.mock.method(storage.cloudinary.uploader, 'upload_stream', (_, done) => new Writable({
    write(chunk, encoding, callback) {
      done({ message: 'Invalid cloud_name Root' });
      callback();
    },
  }));
  const id = randomUUID();
  t.mock.method(BlogImage, 'create', async () => ({ _id: id }));
  const response = await upload();
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.url, '/api/blogs/images/' + id);
});
