import test from 'node:test';
import assert from 'node:assert/strict';
import { removeLegacyTokens, sessionFetch, withRefreshLock } from './session.js';

test('transition removes legacy browser tokens and preserves unrelated preferences', () => {
  const keys = new Set(['eventhub_token', 'eventhub_refresh_token', 'trace_token', 'theme']);
  removeLegacyTokens({ removeItem: key => keys.delete(key) });
  assert.deepEqual([...keys], ['theme']);
});

test('concurrent session expiry triggers one refresh and only one retry per request', async t => {
  let refreshes = 0;
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.headers?.Authorization, undefined);
    if (url === '/api/auth/refresh') {
      refreshes++;
      assert.equal(options.method, 'POST');
      assert.equal(options.body, undefined);
      return Response.json({ success: true });
    }
    calls++;
    return new Response(null, { status: calls <= 2 ? 401 : 200 });
  });
  const results = await Promise.all([sessionFetch('/api/auth/me'), sessionFetch('/api/registrations')]);
  assert.ok(results.every(res => res.ok));
  assert.equal(refreshes, 1);
  assert.equal(calls, 4);
});

test('do not retry denied permissions, login, logout or failed refresh', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    return new Response(null, { status: url === '/api/venues' ? 403 : 401 });
  });
  for (const url of ['/api/venues', '/api/auth/login', '/api/auth/logout', '/api/auth/me']) {
    await sessionFetch(url, { method: 'POST' });
  }
  assert.deepEqual(requests, [
    '/api/venues', '/api/auth/login', '/api/auth/logout', '/api/auth/me', '/api/auth/refresh',
  ]);
});

test('deployment policy disallows inline JavaScript and broad hosting origins', async () => {
  const { default: worker } = await import('../../worker.js');
  const response = await worker.fetch(new Request('https://example.org/'), {
    ASSETS: { fetch: async () => new Response('') },
  });
  assert.equal(response.status, 200);
  const policy = response.headers.get('Content-Security-Policy');
  assert.match(policy, /script-src 'self';/);
  assert.match(policy, /script-src-attr 'none';/);
  assert.doesNotMatch(policy, /connect-src [^;]*\*/);
});

test('refresh uses independent browser locks for Events and Academy', async t => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const seen = [];
  const locks = { request(name, operation) { seen.push(name); return operation(); } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'navigator', saved);
    else delete globalThis.navigator;
  });
  for (const scope of ['events', 'academy']) {
    assert.equal(await withRefreshLock(scope, async () => scope), scope);
  }
  assert.deepEqual(seen, ['trace-refresh-events', 'trace-refresh-academy']);
});
