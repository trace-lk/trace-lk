const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const express = require("express");
const { validateEnvironment, databaseOptions, isProduction } = require("./config");
const { signAccessToken, signRefreshToken, verifyJwt, setAuthCookies } = require("./auth/sessionCookies");

function production() {
  return {
    NODE_ENV: "production",
    MONGO_URI: "mongodb+srv://cluster.example.invalid/trace",
    TRUST_PROXY: "10.2.0.0/16",
    JWT_SECRET: randomBytes(64).toString("hex"),
  };
}

test("hosts enforce production settings even when the runtime mode was omitted", () => {
  const settings = production();
  for (const provider of ["VERCEL", "RENDER"]) {
    const hosted = { ...settings, NODE_ENV: undefined, [provider]: "1" };
    assert.equal(isProduction(hosted), true);
    assert.equal(databaseOptions(hosted).tls, true);
    assert.throws(() => validateEnvironment({ ...hosted, JWT_SECRET: "weak" }), /JWT_SECRET/);
  }
  const { trustProxy } = validateEnvironment(settings);
  const application = express().set("trust proxy", trustProxy);
  assert.equal(application.get("trust proxy fn")("10.2.1.40"), true);
  assert.equal(application.get("trust proxy fn")("203.0.113.4"), false);
  assert.equal(validateEnvironment({ ...settings, TRUST_PROXY: "false" }).trustProxy, false);
  assert.equal(validateEnvironment({ ...settings, TRUST_PROXY: "2" }).trustProxy, 2);
});

test("Render startup ignores retired authenticator settings", () => {
  const env = { ...production(), RENDER: "true" };
  for (const ADMIN_TOTP_KEYS of [undefined, "{}", "{", "false"]) {
    assert.doesNotThrow(() => validateEnvironment({ ...env, ADMIN_TOTP_KEYS }));
  }
});

test("unsafe settings reject startup and never echo supplied secrets", () => {
  const env = production();
  for (const overrides of [
    { JWT_SECRET: "" }, { JWT_SECRET: "a".repeat(128) },
    { MONGO_URI: "" }, { MONGO_URI: env.MONGO_URI + "?tls=false" },
    { MONGO_DIRECT_URI: "mongodb://localhost/?tlsAllowInvalidHostnames=true" },
    { CORS_ORIGINS: "https://*.example.invalid" },
    { TRUST_PROXY: "" }, { TRUST_PROXY: "true" }, { TRUST_PROXY: "0.0.0.0/0" },
    { TRUST_PROXY: "192.168.0.0/39" },
    { JWT_ACCESS_EXPIRES_IN: "3600" }, { JWT_ACCESS_EXPIRES_IN: "24h" },
    { JWT_REFRESH_EXPIRES_IN: "10m" }, { JWT_REFRESH_EXPIRES_IN: "60d" },
  ]) {
    assert.throws(() => validateEnvironment({ ...env, ...overrides }), error =>
      error.message.startsWith("Missing or invalid") && !error.message.includes(env.JWT_SECRET));
  }
});

test("both cookie max ages follow the configured JWT durations", () => {
  Object.assign(process.env, production(), { JWT_ACCESS_EXPIRES_IN: "8m", JWT_REFRESH_EXPIRES_IN: "7d" });
  const claims = { id: "123" };
  const accessToken = signAccessToken(claims);
  const refreshToken = signRefreshToken(claims);
  const durations = [];
  setAuthCookies({ cookie(name, token, options) {
    const decoded = verifyJwt(token);
    assert.equal(options.maxAge, (decoded.exp - decoded.iat) * 1000);
    assert.ok(options.httpOnly && options.secure);
    durations.push(options.maxAge);
  } }, { accessToken, refreshToken });
  assert.deepEqual(durations, [480000, 604800000]);
});
