const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET = process.env.JWT_SECRET || "unit-test-jwt-secret-0123456789abcdef";

const {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyJwt,
  getAccessTokenFromRequest,
  getRefreshTokenFromRequest,
  setAuthCookies,
  clearAuthCookies,
} = require("../../../common/auth/sessionCookies");
const User = require("../model/User");
const { protect } = require("../../../common/middleware/authMiddleware");

test("short-lived access token (~15m) and long-lived refresh token (~14d) have distinct tokenTypes", () => {
  const payload = { id: "507f1f77bcf86cd799439011", email: "admin@trace.lk", role: "admin", tokenVersion: 0 };
  const access = verifyJwt(signAccessToken(payload));
  const refresh = verifyJwt(signRefreshToken(payload));

  assert.equal(access.tokenType, "access");
  assert.equal(refresh.tokenType, "refresh");
  assert.equal(access.exp - access.iat, 15 * 60);
  assert.equal(refresh.exp - refresh.iat, 14 * 24 * 60 * 60);
});

test("setAuthCookies and clearAuthCookies set httpOnly SameSite=Lax cookies on /api", () => {
  const cookies = {};
  const cleared = [];
  const res = {
    req: { secure: true, headers: {} },
    cookie(name, value, opts) {
      cookies[name] = { value, opts };
    },
    clearCookie(name, opts) {
      cleared.push({ name, opts });
    },
  };

  setAuthCookies(res, { accessToken: "acc123", refreshToken: "ref456" });
  assert.equal(cookies[ACCESS_COOKIE_NAME].value, "acc123");
  assert.equal(cookies[ACCESS_COOKIE_NAME].opts.httpOnly, true);
  assert.equal(cookies[ACCESS_COOKIE_NAME].opts.sameSite, "lax");
  assert.equal(cookies[ACCESS_COOKIE_NAME].opts.secure, true);
  assert.equal(cookies[ACCESS_COOKIE_NAME].opts.path, "/api");
  assert.equal(cookies[REFRESH_COOKIE_NAME].value, "ref456");
  assert.equal(cookies[REFRESH_COOKIE_NAME].opts.httpOnly, true);

  clearAuthCookies(res);
  assert.deepEqual(
    cleared.map((c) => c.name),
    [ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME]
  );
});

test("getAccessTokenFromRequest & getRefreshTokenFromRequest support httpOnly cookies and headers", () => {
  const cookieReq = {
    headers: {
      cookie: `${ACCESS_COOKIE_NAME}=cookie-access-jwt; ${REFRESH_COOKIE_NAME}=cookie-refresh-jwt`,
    },
  };
  assert.equal(getAccessTokenFromRequest(cookieReq), "cookie-access-jwt");
  assert.equal(getRefreshTokenFromRequest(cookieReq), "cookie-refresh-jwt");

  const bearerReq = {
    headers: {
      authorization: "Bearer header-access-jwt",
      cookie: `${ACCESS_COOKIE_NAME}=cookie-access-jwt`,
    },
  };
  assert.equal(getAccessTokenFromRequest(bearerReq), "header-access-jwt");
});

test("protect accepts httpOnly access cookie, resolves cross-module email fallback, and rejects refresh tokens", async (t) => {
  const accessToken = signAccessToken({
    id: "507f1f77bcf86cd799439099",
    email: "unified@trace.lk",
    role: "admin",
    tokenVersion: 0,
  });
  const refreshToken = signRefreshToken({
    id: "507f1f77bcf86cd799439099",
    email: "unified@trace.lk",
    role: "admin",
    tokenVersion: 0,
  });

  t.mock.method(User, "findById", () => ({
    select() { return this; },
    maxTimeMS: async () => null,
  }));
  t.mock.method(User, "findOne", () => ({
    select() { return this; },
    maxTimeMS: async () => ({
      _id: "507f1f77bcf86cd799439011",
      email: "unified@trace.lk",
      role: "admin",
      tokenVersion: 0,
    }),
  }));

  // 1. Access cookie passes via cross-module email fallback
  let nextCalled = false;
  const req1 = { headers: { cookie: `${ACCESS_COOKIE_NAME}=${accessToken}` } };
  const res1 = { code: 200, status(c) { this.code = c; return this; }, json(d) { this.body = d; } };
  await protect(req1, res1, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(req1.user.email, "unified@trace.lk");

  // 2. Refresh token rejected when sent as access cookie
  nextCalled = false;
  const req2 = { headers: { cookie: `${ACCESS_COOKIE_NAME}=${refreshToken}` } };
  const res2 = { code: 200, status(c) { this.code = c; return this; }, json(d) { this.body = d; } };
  await protect(req2, res2, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res2.code, 401);
});
