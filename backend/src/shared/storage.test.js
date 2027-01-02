const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const storage = require('./storage');

test('runtime uploads share one root and stay separate from public and legacy files', () => {
  const root = path.resolve(__dirname, '../../storage/uploads');
  assert.equal(storage.eventUploads, path.join(root, 'events'));
  assert.equal(storage.academyUploads, path.join(root, 'academy'));
  assert.equal(new Set(Object.values(storage)).size, 4);
  assert.equal(storage.legacyEvents, path.resolve(__dirname, '../../public/uploads'));
  assert.equal(storage.legacyAcademy, path.resolve(__dirname, '../../uploads'));
});
