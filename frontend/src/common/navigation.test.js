import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_HUB_HREF,
  getLegacyAdminHref,
  shouldHandleSpaClick,
} from './navigation.js';

test('getLegacyAdminHref maps legacy event and academy admin paths to unified AdminHub', () => {
  assert.equal(getLegacyAdminHref('/admin'), `${ADMIN_HUB_HREF}/events`);
  assert.equal(getLegacyAdminHref('/events/admin/'), `${ADMIN_HUB_HREF}/events`);
  assert.equal(getLegacyAdminHref('/innovation-academy/admin'), `${ADMIN_HUB_HREF}/academy`);
  assert.equal(getLegacyAdminHref('/innovation-academy/admin/programs'), `${ADMIN_HUB_HREF}/academy/programs`);
  assert.equal(getLegacyAdminHref('/innovation-academy/admin/contact-messages'), `${ADMIN_HUB_HREF}/contact-messages`);
  assert.equal(getLegacyAdminHref('/about'), null);
});

test('shouldHandleSpaClick handles plain left clicks on internal links and skips modifier/external/hash links', () => {
  globalThis.window = { location: { origin: 'https://www.traceprojects.org.lk' } };

  const plainClick = { defaultPrevented: false, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
  assert.equal(shouldHandleSpaClick(plainClick, '/about'), true);
  assert.equal(shouldHandleSpaClick(plainClick, '/events'), true);
  assert.equal(shouldHandleSpaClick({ ...plainClick, ctrlKey: true }, '/about'), false);
  assert.equal(shouldHandleSpaClick({ ...plainClick, metaKey: true }, '/about'), false);
  assert.equal(shouldHandleSpaClick({ ...plainClick, button: 1 }, '/about'), false);
  assert.equal(shouldHandleSpaClick({ ...plainClick, defaultPrevented: true }, '/about'), false);
  assert.equal(shouldHandleSpaClick(plainClick, '#contact'), false);
  assert.equal(shouldHandleSpaClick(plainClick, 'mailto:connect@trace.lk'), false);
  assert.equal(shouldHandleSpaClick(plainClick, 'tel:+94706706791'), false);
  assert.equal(shouldHandleSpaClick(plainClick, 'https://external.example.com/page'), false);
});
