const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { Readable, Writable } = require('node:stream');
const { spawnSync } = require('node:child_process');

test('URL takes precedence and unsafe options fail without leaking credentials', () => {
  const secret = randomUUID();
  const url = 'cloudinary://123:' + secret + '@demo';
  const check = value => spawnSync(process.execPath, ['-e',
    "const s = require('./cloudinary'); if (!s.isCloudinaryConfigured || s.cloudinary.config().cloud_name !== 'demo') process.exit(2)"
  ], { cwd: __dirname, env: { ...process.env, CLOUDINARY_URL: value, CLOUDINARY_CLOUD_NAME: 'Root' }, encoding: 'utf8' });
  assert.equal(check(url).status, 0);
  const invalid = check(url + '?secure=false');
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stderr.includes(secret), false);
});

test('configured image uploads use Cloudinary and return the HTTPS URL', async t => {
  delete process.env.CLOUDINARY_URL;
  process.env.CLOUDINARY_CLOUD_NAME = ' demo ';
  process.env.CLOUDINARY_API_KEY = randomUUID();
  process.env.CLOUDINARY_API_SECRET = randomUUID();
  const storage = require('./cloudinary');
  assert.equal(storage.isCloudinaryConfigured, true);
  assert.equal(storage.cloudinary.config().cloud_name, 'demo');
  assert.equal(storage.cloudinary.config().secure, true);
  const url = 'https://res.cloudinary.com/demo/image/upload/test.png';
  t.mock.method(storage.cloudinary.uploader, 'upload_stream', (options, done) => {
    assert.equal(options.resource_type, 'image');
    assert.ok(options.allowed_formats.includes('png'));
    return new Writable({
      write(chunk, encoding, next) { next(); },
      final(next) { done(null, { secure_url: url }); next(); },
    });
  });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  const file = { originalname: 'sample.png', mimetype: 'image/png', stream: Readable.from([png], { objectMode: false }) };
  const result = await new Promise((resolve, reject) => {
    storage.upload.storage._handleFile({}, file, (err, data) => err ? reject(err) : resolve(data));
  });
  assert.equal(result.secure_url, url);
});
