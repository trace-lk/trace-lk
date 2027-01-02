const { createHash, randomUUID } = require("node:crypto");
const { lifetimes } = require("../config");
const store = require("./sessionStore");
const {
  verifyJwt, signAccessToken, signRefreshToken, setAuthCookies, clearAuthCookies,
  getAccessTokenFromRequest, getRefreshTokenFromRequest, isAdminRole,
} = require("./sessionCookies");

const hash = value => createHash("sha256").update(value).digest("hex");
const userId = user => String(user._id || user.id);

function identity(user, scope) {
  return { scope, userId: userId(user), version: user.tokenVersion || 0,
    ...(isAdminRole(user.role) && { adminRole: user.role }) };
}

function tokenPair(fields, sid) {
  const claims = { id: fields.userId, tokenVersion: fields.version, sid };
  return {
    accessToken: signAccessToken(claims, fields.scope),
    refreshToken: signRefreshToken(claims, fields.scope),
  };
}

function rotation(tokens) {
  return {
    refreshHash: hash(tokens.refreshToken),
    lastRefreshAt: new Date(),
    expiresAt: new Date(Date.now() + lifetimes().refresh * 1000),
  };
}

async function start(req, res, user, scope) {
  const fields = identity(user, scope);
  const sid = randomUUID();
  const tokens = tokenPair(fields, sid);
  // Display only a coarse label. Never use the client header for authorization.
  const agent = req.headers?.["user-agent"] || "";
  const device = /Android|iPhone|iPad|Mobile/i.test(agent) ? "Mobile browser" :
    /Edg\//.test(agent) ? "Edge" : /Firefox\//.test(agent) ? "Firefox" :
    /Chrome\//.test(agent) ? "Chrome" : /Safari\//.test(agent) ? "Safari" : "Browser";
  await store.create({ _id: sid, device, ...fields, createdAt: new Date(), ...rotation(tokens) });
  setAuthCookies(res, tokens, scope);
  req.log?.info({ event: "session_started", scope, privileged: isAdminRole(user.role) }, "Authentication succeeded");
  return true;
}

async function authenticate(req, user, decoded, scope) {
  const fields = identity(user, scope);
  if (fields.version !== decoded.tokenVersion || fields.userId !== decoded.id ||
      decoded.tokenType !== "access" || decoded.aud !== scope) return false;
  const filter = { ...fields, _id: decoded.sid };
  if (!await store.active(filter)) return false;
  req.authSession = filter;
  return true;
}

async function refresh(req, res, user, decoded, scope) {
  const fields = identity(user, scope);
  const incoming = getRefreshTokenFromRequest(req, scope);
  if (fields.userId === decoded.id && fields.version === decoded.tokenVersion &&
      decoded.tokenType === "refresh" && decoded.aud === scope) {
    const filter = { _id: decoded.sid, ...fields };
    const tokens = tokenPair(fields, decoded.sid);
    if (await store.rotate({ ...filter, refreshHash: hash(incoming) }, rotation(tokens))) {
      setAuthCookies(res, tokens, scope);
      return true;
    }
    // A previously used refresh token revokes this login, including its
    // newest access token. Other devices and the other app stay signed in.
    if (await store.revoke(filter)) {
      req.log?.warn({ event: "refresh_reuse", scope, requestId: req.id }, "Reused refresh token. Device session revoked");
    }
  }
  clearAuthCookies(res, scope);
  res.status(401).json({ success: false, message: "Session ended. Please sign in again." });
  return false;
}

function logout(scope) {
  return async (req, res) => {
    clearAuthCookies(res, scope);
    const decoded = verifyJwt(getAccessTokenFromRequest(req, scope), scope) ||
      verifyJwt(getRefreshTokenFromRequest(req, scope), scope);
    if (decoded) await store.revoke({ _id: decoded.sid, scope, userId: decoded.id });
    return res.json({ success: true, message: "Signed out on this device." });
  };
}

function sessionRoutes(router, protect) {
  router.get("/sessions", protect, async (req, res) => {
    const { _id: current, ...owner } = req.authSession;
    const sessions = await store.list(owner);
    res.json({ success: true, data: sessions.map(({ _id, device, createdAt, lastRefreshAt, expiresAt }) =>
      ({ id: _id, device, current: current === _id, createdAt, lastRefreshAt, expiresAt })) });
  });
  router.delete("/sessions/:id", protect, async (req, res) => {
    const id = req.params.id;
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) {
      return res.status(400).json({ success: false, message: "Invalid session identifier." });
    }
    if (!await store.revoke({ ...req.authSession, _id: id })) {
      return res.status(404).json({ success: false, message: "Session not found." });
    }
    if (id === req.authSession._id) clearAuthCookies(res, req.authSession.scope);
    return res.json({ success: true });
  });
}

module.exports = { start, authenticate, refresh, logout, sessionRoutes };
