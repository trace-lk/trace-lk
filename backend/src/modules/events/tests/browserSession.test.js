const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = require('node:crypto').randomBytes(64).toString('hex');
const { Secret, TOTP } = require('otpauth');
process.env.CORS_ORIGINS = '';
process.env.MONGO_URI = '';
process.env.MONGODB_URI = '';
process.env.MONGO_DIRECT_URI = '';
process.env.SENTRY_DSN = '';

const app = require('../../../app');
const User = require('../models/User');
const { mockStore } = require('../../academy/config/mockStore');
const { verifyJwt, signAccessToken } = require('../../../shared/auth/sessionCookies');

async function start(t) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  return (path, options = {}) => fetch(base + path, options);
}

const origin = 'https://www.tracesrilanka.lk';
const post = (cookie, body = {}) => ({
  method: 'POST', headers: { origin, cookie, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

async function sessionCookies(response) {
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const body = await response.json();
  assert.equal(body.success, true);
  for (const item of [body, body.data || {}]) {
    assert.equal('token' in item, false);
    assert.equal('refreshToken' in item, false);
  }
  const cookies = response.headers.getSetCookie();
  assert.equal(cookies.length, 2);
  for (const cookie of cookies) {
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.match(cookie, /Path=\/api/);
  }
  return cookies.map(cookie => cookie.split(';')[0]).join('; ');
}

test('Events and Academy login, refresh and logout keep independent cookie sessions', async t => {
  const request = await start(t);
  const password = randomUUID();
  const email = 'test@example.invalid';
  const user = { _id: '507f1f77bcf86cd799439011', email, role: 'admin', tokenVersion: 0,
    comparePassword: async value => value === password };
  t.mock.method(User, 'findOne', async () => user);
  t.mock.method(User, 'findById', id => {
    const record = id === user._id ? user : null;
    return { select: () => ({ ...record, maxTimeMS: async () => record }) };
  });
  const academy = { id: 'academy-user', email, password: bcrypt.hashSync(password, 4), role: 'participant' };
  mockStore.users.push(academy);
  t.after(() => mockStore.users.splice(mockStore.users.indexOf(academy), 1));

  const secret = new Secret({ size: 20 });
  process.env.ADMIN_TOTP_KEYS = JSON.stringify({ ['events:' + user._id]: secret.base32 });
  const mfaCode = new TOTP({ secret }).generate();
  const events = await sessionCookies(await request('auth/login', post('', { email, password, mfaCode })));
  const learning = await sessionCookies(await request('academy/auth/login', post(events, { email, password })));
  const cookie = events + '; ' + learning;
  const get = path => request(path, { headers: { cookie } });
  assert.equal((await (await get('auth/me')).json()).data.id, user._id);
  const me = await (await get('academy/auth/me')).json();
  assert.equal(me.user.id, academy.id);
  assert.equal(me.user.password, undefined);
  assert.equal(me.user.tokenVersion, undefined);
  assert.equal((await request('academy/users/participants', { headers: { cookie } })).status, 403);
  await sessionCookies(await request('auth/refresh', post(cookie)));
  await sessionCookies(await request('academy/auth/refresh', post(cookie)));

  const logout = await request('academy/auth/logout', post(cookie));
  assert.equal(logout.status, 200);
  assert.equal(logout.headers.getSetCookie().length, 2);
  assert.equal((await get('academy/auth/me')).status, 401);
  assert.equal((await request('academy/auth/refresh', post(cookie))).status, 401);
  assert.equal((await get('auth/me')).status, 200);
  user.tokenVersion++;
  assert.equal((await get('auth/me')).status, 401);
  assert.equal((await request('auth/refresh', post(cookie))).status, 401);
});

test('JWTs cannot cross module boundaries, even for identical user ids', () => {
  const claims = { id: 'shared-id', tokenVersion: 1 };
  assert.equal(verifyJwt(signAccessToken(claims), 'academy'), null);
  assert.equal(verifyJwt(signAccessToken(claims, 'academy')), null);
});

test('production only accepts approved browser origins and rejects missing cookie-write origins', async t => {
  const request = await start(t);
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  t.after(() => { process.env.NODE_ENV = previous; });
  const cookie = 'trace_access_token=invalid';
  for (const untrusted of [undefined, 'null', 'http://localhost:4000', 'https://unlisted.trace.lk']) {
    const headers = untrusted ? { origin: untrusted, cookie } : { cookie };
    const response = await request('auth/logout', { method: 'POST', headers });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('set-cookie'), null);
  }
  const allowed = await request('auth/logout', post(cookie));
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get('access-control-allow-origin'), origin);
  assert.match(allowed.headers.get('content-security-policy'), /script-src 'self';/);
  assert.match(allowed.headers.get('set-cookie'), /Secure/);
});

test('server exceptions return a safe error with a correlation id', async t => {
  const request = await start(t);
  const privateDetail = randomUUID();
  t.mock.method(User, 'findOne', async () => { throw new Error(privateDetail); });
  const response = await request('auth/login', post('', { email: 'test@example.invalid', password: randomUUID() }));
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    success: false, requestId: response.headers.get('x-request-id'), message: 'Internal server error',
  });
});

test('failed production revocation clears browser cookies without reporting success', async t => {
  const request = await start(t);
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  t.after(() => { process.env.NODE_ENV = before; });
  for (const [audience, name, route] of [
    ['academy', 'trace_academy_access', 'academy/auth/logout'],
    ['events', 'trace_access_token', 'auth/logout'],
  ]) {
    const token = signAccessToken({ id: '507f1f77bcf86cd799439011' }, audience);
    const response = await request(route, post(name + '=' + token));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).success, false);
    assert.equal(response.headers.getSetCookie().length, 2);
  }
});

test('login and contact requests have small limits while media editors and multipart keep their contracts', async t => {
  const request = await start(t);
  const tooLarge = { text: 'a'.repeat(17000) };
  for (const path of ['auth/login', 'academy/auth/login', 'auth/refresh']) {
    const response = await request(path, post('', tooLarge));
    assert.equal(response.status, 413);
    assert.equal((await response.json()).message, 'Request too large');
  }
  const form = await request('auth/login', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'email=' + tooLarge.text,
  });
  assert.equal(form.status, 413);
  const large = { text: 'a'.repeat(70000) };
  assert.equal((await request('academy/contact', post('', large))).status, 413);
  assert.equal((await request('events', post('', large))).status, 401);
  assert.equal((await request('auth/profile', { ...post('', large), method: 'PUT' })).status, 401);
});

function syntheticAccount(t, scope, role) {
  const password = randomUUID();
  const email = randomUUID() + '@example.invalid';
  const id = randomUUID();
  const user = { _id: id, id, email, role, tokenVersion: 0,
    password: bcrypt.hashSync(password, 4), comparePassword: async value => value === password };
  if (scope === 'academy') {
    mockStore.users.push(user);
    t.after(() => mockStore.users.splice(mockStore.users.indexOf(user), 1));
  } else {
    t.mock.method(User, 'findOne', async () => user);
    t.mock.method(User, 'findById', () => ({ select: () => ({ ...user, maxTimeMS: async () => user }) }));
  }
  return { email, password, id };
}

for (const scope of ['events', 'academy']) {
  const prefix = scope === 'events' ? 'auth/' : 'academy/auth/';
  test(scope + ' rotates refresh tokens, rejects reuse and isolates devices', async t => {
    const request = await start(t);
    const { email, password } = syntheticAccount(t, scope, scope === 'events' ? 'user' : 'participant');
    const login = async () => sessionCookies(await request(prefix + 'login', post('', { email, password })));
    const get = (path, cookie) => request(prefix + path, { headers: { cookie } });
    const first = await login();
    const second = await login();
    assert.notEqual(first, second);
    const rotated = await sessionCookies(await request(prefix + 'refresh', post(first)));
    assert.notEqual(first.split('; ')[1], rotated.split('; ')[1]);
    assert.equal((await get('me', rotated)).status, 200);
    assert.equal((await request(prefix + 'refresh', post(first))).status, 401);
    assert.equal((await get('me', rotated)).status, 401);
    assert.equal((await request(prefix + 'refresh', post(rotated))).status, 401);
    assert.equal((await get('me', second)).status, 200);

    const third = await login();
    const { data } = await (await get('sessions', second)).json();
    assert.equal(data.length, 2);
    assert.equal(data.filter(session => session.current).length, 1);
    assert.doesNotMatch(JSON.stringify(data), /hash|factor|userId|token/i);
    const other = data.find(session => !session.current);
    const revoke = id => request(prefix + 'sessions/' + id, { method: 'DELETE', headers: { cookie: second, origin } });
    assert.equal((await revoke(randomUUID())).status, 404);
    assert.equal((await revoke(other.id)).status, 200);
    assert.equal((await get('me', third)).status, 401);
    assert.equal((await get('me', second)).status, 200);
    const fourth = await login();
    assert.equal((await request(prefix + 'logout', post(second))).status, 200);
    assert.equal((await get('me', second)).status, 401);
    assert.equal((await get('me', fourth)).status, 200);
    const race = await Promise.all([1, 2].map(() => request(prefix + 'refresh', post(fourth))));
    assert.deepEqual(race.map(response => response.status).sort(), [200, 401]);
    const winner = await sessionCookies(race.find(response => response.status === 200));
    assert.equal((await get('me', winner)).status, 401);
  });

  test(scope + ' accepts local admin passwords without configured keys and rechecks enrollment', async t => {
    const request = await start(t);
    const { email, password, id } = syntheticAccount(t, scope, 'admin');
    const previous = process.env.ADMIN_TOTP_KEYS;
    t.after(() => {
      if (previous === undefined) delete process.env.ADMIN_TOTP_KEYS;
      else process.env.ADMIN_TOTP_KEYS = previous;
    });
    process.env.ADMIN_TOTP_KEYS = '{}';
    const login = value => request(prefix + 'login', post('', { email, password: value }));
    const denied = await login(randomUUID());
    assert.equal(denied.status, 401);
    assert.equal(denied.headers.get('set-cookie'), null);
    const cookie = await sessionCookies(await login(password));
    const me = () => request(prefix + 'me', { headers: { cookie } });
    assert.equal((await me()).status, 200);
    process.env.ADMIN_TOTP_KEYS = JSON.stringify({ [scope + ':' + id]: new Secret({ size: 20 }).base32 });
    assert.equal((await me()).status, 401);
    assert.equal((await request(prefix + 'refresh', post(cookie))).status, 401);
  });

  test(scope + ' enforces privileged MFA, throttles guessing and invalidates sessions on key replacement', async t => {
    const request = await start(t);
    const { email, password, id } = syntheticAccount(t, scope, scope === 'events' ? 'branch_admin' : 'admin');
    const login = code => request(prefix + 'login', post('', { email, password, mfaCode: code }));
    const setKey = secret => {
      process.env.ADMIN_TOTP_KEYS = JSON.stringify({ [scope + ':' + id]: secret.base32 });
    };
    const secret = new Secret({ size: 20 });
    process.env.ADMIN_TOTP_KEYS = JSON.stringify({ 'events:another': new Secret({ size: 20 }).base32 });
    assert.equal((await login()).status, 403);
    setKey(secret);
    const challenge = await login();
    assert.equal(challenge.status, 401);
    assert.equal(challenge.headers.get('set-cookie'), null);
    assert.equal((await challenge.json()).mfaRequired, true);
    const code = new TOTP({ secret }).generate();
    const cookie = await sessionCookies(await login(code));
    const replay = await login(code);
    assert.equal(replay.status, 401);
    assert.equal(replay.headers.get('set-cookie'), null);
    const me = () => request(prefix + 'me', { headers: { cookie } });
    assert.equal((await me()).status, 200);
    for (let i = 0; i < 3; i++) assert.equal((await login(code)).status, 401);
    assert.equal((await login(code)).status, 429);
    setKey(new Secret({ size: 20 }));
    assert.equal((await me()).status, 401);
    assert.equal((await request(prefix + 'refresh', post(cookie))).status, 401);
  });
}
