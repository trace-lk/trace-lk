const { randomUUID, createHash } = require("node:crypto");
const { Secret } = require("otpauth");
const { signAccessToken, isAdminRole } = require("../../../shared/auth/sessionCookies");
const store = require("../../../shared/auth/sessionStore");

// Seed an authenticated device for tests of protected endpoints. Login and
// factor verification are exercised separately through the HTTP login routes.
async function device(id, role, scope = "events") {
  const sid = randomUUID();
  let factor = null;
  if (isAdminRole(role)) {
    const keys = JSON.parse(process.env.ADMIN_TOTP_KEYS || "{}");
    const key = keys[scope + ":" + id] ||= new Secret({ size: 20 }).base32;
    process.env.ADMIN_TOTP_KEYS = JSON.stringify(keys);
    factor = createHash("sha256").update(key).digest("hex");
  }
  await store.create({ _id: sid, scope, userId: id, version: 0, factor, createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60000), refreshHash: randomUUID() });
  return signAccessToken({ id, sid }, scope);
}
module.exports = { device };
