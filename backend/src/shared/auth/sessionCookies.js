const jwt = require("jsonwebtoken");

const ACCESS_COOKIE_NAME = "trace_access_token";
const REFRESH_COOKIE_NAME = "trace_refresh_token";

const { randomUUID } = require("node:crypto");
const { jwtSecret: getJwtSecret, isProduction, lifetimes } = require("../config");

function sign({ id, tokenVersion = 0, sid = randomUUID() }, audience, tokenType) {
  return jwt.sign({ id: String(id), sid, tokenVersion, tokenType }, getJwtSecret(), {
    issuer: "trace-api", audience, algorithm: "HS256", jwtid: randomUUID(),
    expiresIn: lifetimes()[tokenType],
  });
}

const signAccessToken = (claims, audience = "events") => sign(claims, audience, "access");
const signRefreshToken = (claims, audience = "events") => sign(claims, audience, "refresh");

const verifyJwt = (token, audience = "events") => {
  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"], issuer: "trace-api", audience,
    });
    if (payload.aud !== audience || typeof payload.id !== "string" || !payload.id || !Number.isSafeInteger(payload.exp) ||
        typeof payload.sid !== "string" || !payload.sid || typeof payload.jti !== "string" ||
        !Number.isSafeInteger(payload.tokenVersion) || !["access", "refresh"].includes(payload.tokenType)) return null;
    return payload;
  } catch {
    return null;
  }
};

const parseCookies = (req) => {
  const header = req?.headers?.cookie;
  if (!header || typeof header !== "string") return {};
  const result = Object.create(null);
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
};

const extractBearerToken = (req) => {
  const auth = req?.headers?.authorization;
  if (auth && auth.startsWith("Bearer ")) {
    const token = auth.slice(7).trim();
    if (token && token !== "null" && token !== "undefined") {
      return token;
    }
  }
  return null;
};

const cookieNames = (scope) => scope === "academy"
  ? ["trace_academy_access", "trace_academy_refresh"]
  : [ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME];

const getAccessTokenFromRequest = (req, scope) => {
  const bearer = extractBearerToken(req);
  if (bearer) return bearer;
  const cookies = parseCookies(req);
  const cookieToken = cookies[cookieNames(scope)[0]];
  return cookieToken && cookieToken !== "null" && cookieToken !== "undefined" ? cookieToken : null;
};

const getRefreshTokenFromRequest = (req, scope) => {
  const cookies = parseCookies(req);
  const refresh = cookies[cookieNames(scope)[1]];
  if (refresh) return refresh;
  if (req?.body?.refreshToken && typeof req.body.refreshToken === "string") {
    return req.body.refreshToken.trim();
  }
  return extractBearerToken(req);
};

const buildCookieOptions = (req, maxAge) => {
  return {
    httpOnly: true,
    secure: isProduction() || Boolean(req?.secure),
    sameSite: "lax",
    path: "/api",
    maxAge,
  };
};

const setAuthCookies = (res, { accessToken, refreshToken }, scope) => {
  const [access, refresh] = cookieNames(scope);
  if (!res || typeof res.cookie !== "function") return;
  if (accessToken) {
    res.cookie(access, accessToken, buildCookieOptions(res.req, lifetimes().access * 1000));
  }
  if (refreshToken) {
    res.cookie(refresh, refreshToken, buildCookieOptions(res.req, lifetimes().refresh * 1000));
  }
};

const clearAuthCookies = (res, scope) => {
  const [access, refresh] = cookieNames(scope);
  if (!res || typeof res.clearCookie !== "function") return;
  const baseOpts = buildCookieOptions(res.req, 0);
  delete baseOpts.maxAge;
  res.clearCookie(access, baseOpts);
  res.clearCookie(refresh, baseOpts);
};

const isAdminRole = (role) => ["admin", "super_admin", "branch_admin"].includes(role);
const mapEventRoleToAcademy = (role) => (["admin", "super_admin"].includes(role) ? "admin" : "participant");
const mapAcademyRoleToEvent = (role) => (role === "admin" ? "admin" : "user");

module.exports = {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getJwtSecret,
  signAccessToken,
  signRefreshToken,
  verifyJwt,
  parseCookies,
  getAccessTokenFromRequest,
  getRefreshTokenFromRequest,
  setAuthCookies,
  clearAuthCookies,
  isAdminRole,
  mapEventRoleToAcademy,
  mapAcademyRoleToEvent,
};
