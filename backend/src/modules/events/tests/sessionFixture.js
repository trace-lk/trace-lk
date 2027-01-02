const { randomUUID } = require("node:crypto");
const { signAccessToken, isAdminRole } = require("../../../shared/auth/sessionCookies");
const store = require("../../../shared/auth/sessionStore");

// Seed an authenticated device for protected endpoint tests.
async function device(id, role, scope = "events") {
  const sid = randomUUID();
  await store.create({ _id: sid, scope, userId: id, version: 0, ...(isAdminRole(role) && { adminRole: role }), createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60000), refreshHash: randomUUID() });
  return signAccessToken({ id, sid }, scope);
}
module.exports = { device };
