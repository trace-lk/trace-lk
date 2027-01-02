const { isIP } = require("node:net");

const isProduction = (env = process.env) =>
  env.NODE_ENV === "production" || Boolean(env.RENDER || env.VERCEL);

function invalid(key) {
  throw new Error("Missing or invalid security configuration for " + key);
}

function jwtSecret(env = process.env) {
  const value = env.JWT_SECRET;
  if (!value?.trim()) invalid("JWT_SECRET");
  if (isProduction(env)) {
    // Require at least 256 bits of key material in a recognized encoding.
    const hex = /^(?:[a-fA-F0-9]{2}){32,128}$/.test(value);
    const encoded = /^[A-Za-z0-9+/_-]{43,171}={0,2}$/.test(value);
    if (!hex && !encoded) invalid("JWT_SECRET");
    const bytes = Buffer.from(value, hex ? "hex" : "base64");
    if (bytes.length < 32 || new Set(bytes).size < 20 ||
        /example|changeme|placeholder|your[_-]?secret/i.test(value)) invalid("JWT_SECRET");
  }
  return value;
}

function duration(value, key, min, max) {
  const match = /^([1-9]\d{0,7})(s|m|h|d)$/.exec(value);
  if (!match) invalid(key);
  const seconds = Number(match[1]) * ({ s: 1, m: 60, h: 3600, d: 86400 })[match[2]];
  if (seconds < min || seconds > max) invalid(key);
  return seconds;
}

function lifetimes(env = process.env) {
  const access = duration(env.JWT_ACCESS_EXPIRES_IN ?? "15m", "JWT_ACCESS_EXPIRES_IN", 60, 3600);
  const refresh = duration(env.JWT_REFRESH_EXPIRES_IN ?? "14d", "JWT_REFRESH_EXPIRES_IN", 300, 2592000);
  if (refresh <= access) invalid("JWT_REFRESH_EXPIRES_IN");
  return { access, refresh };
}

function proxyTrust(env = process.env) {
  const setting = env.TRUST_PROXY?.trim();
  if (!setting && !isProduction(env)) return false;
  if (setting === "false" || setting === "0") return false;
  if (/^[1-8]$/.test(setting)) return Number(setting);
  if (!setting) invalid("TRUST_PROXY");
  const addresses = setting.split(",").map(value => value.trim());
  for (const value of addresses) {
    const [ip, prefix, ...extra] = value.split("/");
    const family = isIP(ip);
    if (!family || extra.length || (prefix !== undefined &&
        (!/^[1-9]\d{0,2}$/.test(prefix) || Number(prefix) > (family === 4 ? 32 : 128)))) {
      invalid("TRUST_PROXY");
    }
  }
  return addresses;
}

function mfaKeys(env = process.env) {
  let keys;
  try { keys = JSON.parse(env.ADMIN_TOTP_KEYS ?? "{}"); }
  catch { invalid("ADMIN_TOTP_KEYS"); }
  if (!keys || typeof keys !== "object" || Array.isArray(keys)) invalid("ADMIN_TOTP_KEYS");
  const seen = new Set();
  for (const [id, value] of Object.entries(keys)) {
    if (!/^(events|academy):[a-zA-Z0-9_-]{1,100}$/.test(id) ||
        typeof value !== "string" || !/^[A-Z2-7]{32}$/.test(value) ||
        new Set(value).size < 10 || seen.has(value)) invalid("ADMIN_TOTP_KEYS");
    seen.add(value);
  }
  return keys;
}

function databaseOptions(env = process.env) {
  return isProduction(env) ? { tls: true, tlsAllowInvalidCertificates: false, tlsAllowInvalidHostnames: false } : {};
}

function validateEnvironment(env = process.env) {
  if (env.NODE_ENV && !["production", "development", "test"].includes(env.NODE_ENV)) invalid("NODE_ENV");
  jwtSecret(env);
  lifetimes(env);
  const trustProxy = proxyTrust(env);
  const keys = mfaKeys(env);
  if (isProduction(env)) {
    if (!Object.keys(keys).length) invalid("ADMIN_TOTP_KEYS");
    validateDatabase(env);
    validateOrigins(env);
  }
  return { trustProxy };
}

function validateDatabase(env) {
  const primary = env.MONGO_URI || env.MONGODB_URI;
  if (!primary) invalid("MONGO_URI");
  for (const uri of [primary, env.MONGO_DIRECT_URI].filter(Boolean)) {
    if (!/^mongodb(?:\+srv)?:\/\/[^/?\s]+/.test(uri)) invalid("MongoDB URI");
    const options = new URLSearchParams(uri.split("?")[1] || "");
    for (const [key, value] of options) {
      if (/^(tls|ssl)$/i.test(key) && value !== "true") invalid("MongoDB TLS");
      if (/^(tlsInsecure|tlsAllowInvalidCertificates|tlsAllowInvalidHostnames)$/i.test(key) &&
          value !== "false") invalid("MongoDB TLS");
    }
  }
}

function validateOrigins(env) {
  for (const item of (env.CORS_ORIGINS || "").split(",").map(v => v.trim()).filter(Boolean)) {
    if (!URL.canParse(item) || !item.startsWith("https://") || item.includes("*") ||
        new URL(item).origin !== item.replace(/\/$/, "")) invalid("CORS_ORIGINS");
  }
}

module.exports = { validateDatabase, validateOrigins, isProduction, validateEnvironment, proxyTrust, databaseOptions, jwtSecret, lifetimes, mfaKeys };
