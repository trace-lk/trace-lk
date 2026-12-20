const jwt = require("jsonwebtoken");

const ACCESS_COOKIE_NAME = "trace_access_token";
const REFRESH_COOKIE_NAME = "trace_refresh_token";

const ACCESS_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("FATAL: JWT_SECRET environment variable is required.");
  }
  return secret;
};

const getAccessExpiresIn = () => process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const getRefreshExpiresIn = () => process.env.JWT_REFRESH_EXPIRES_IN || "14d";

const signAccessToken = (payload) =>
  jwt.sign({ ...payload, tokenType: "access" }, getJwtSecret(), {
    expiresIn: getAccessExpiresIn(),
  });

const signRefreshToken = (payload) =>
  jwt.sign({ ...payload, tokenType: "refresh" }, getJwtSecret(), {
    expiresIn: getRefreshExpiresIn(),
  });

const verifyJwt = (token) => {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
};

const parseCookies = (req) => {
  const header = req?.headers?.cookie;
  if (!header || typeof header !== "string") return {};
  const result = {};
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

const getAccessTokenFromRequest = (req) => {
  const bearer = extractBearerToken(req);
  if (bearer) return bearer;
  const cookies = parseCookies(req);
  const cookieToken = cookies[ACCESS_COOKIE_NAME];
  return cookieToken && cookieToken !== "null" && cookieToken !== "undefined" ? cookieToken : null;
};

const getRefreshTokenFromRequest = (req) => {
  const cookies = parseCookies(req);
  if (cookies[REFRESH_COOKIE_NAME]) return cookies[REFRESH_COOKIE_NAME];
  if (req?.body?.refreshToken && typeof req.body.refreshToken === "string") {
    return req.body.refreshToken.trim();
  }
  return extractBearerToken(req);
};

const buildCookieOptions = (req, maxAge) => {
  const isProd = process.env.NODE_ENV === "production";
  const isHttps = Boolean(req?.secure || req?.headers?.["x-forwarded-proto"] === "https");
  return {
    httpOnly: true,
    secure: isProd || isHttps,
    sameSite: "lax",
    path: "/api",
    maxAge,
  };
};

const setAuthCookies = (res, { accessToken, refreshToken }) => {
  if (!res || typeof res.cookie !== "function") return;
  if (accessToken) {
    res.cookie(ACCESS_COOKIE_NAME, accessToken, buildCookieOptions(res.req, ACCESS_MAX_AGE_MS));
  }
  if (refreshToken) {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, buildCookieOptions(res.req, REFRESH_MAX_AGE_MS));
  }
};

const clearAuthCookies = (res) => {
  if (!res || typeof res.clearCookie !== "function") return;
  const baseOpts = buildCookieOptions(res.req, 0);
  delete baseOpts.maxAge;
  res.clearCookie(ACCESS_COOKIE_NAME, baseOpts);
  res.clearCookie(REFRESH_COOKIE_NAME, baseOpts);
};

const isAdminRole = (role) => ["admin", "super_admin", "branch_admin"].includes(role);
const mapEventRoleToAcademy = (role) => (isAdminRole(role) ? "admin" : "participant");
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
