#!/usr/bin/env node
/**
 * Safe, idempotent user synchronization / migration script between
 * `users` (Event & Space / Blog) and `academy_users` (Innovation Academy).
 *
 * Usage:
 *   node scripts/migrateUsers.js           # Dry run (default — makes no DB writes)
 *   node scripts/migrateUsers.js --apply   # Apply changes (test on a DB copy first!)
 *
 * Guarantees:
 * - Never deletes any user document or alters any ObjectId (keeps ProgramRegistration/Registration refs intact).
 * - Never overwrites an existing password hash.
 * - Normalizes emails and mirrors missing accounts across both collections with consistent roles.
 */
const mongoose = require("mongoose");
const { loadSharedEnv } = require("../common/env");
const { mapEventRoleToAcademy, mapAcademyRoleToEvent, isAdminRole } = require("../common/auth/sessionCookies");

loadSharedEnv();

const APPLY = process.argv.includes("--apply");

async function run() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error("ERROR: MONGO_URI environment variable is required.");
    process.exit(1);
  }

  console.log(`[migrateUsers] Mode: ${APPLY ? "APPLY (writes enabled)" : "DRY RUN (no writes)"}`);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });

  const usersCol = mongoose.connection.collection("users");
  const academyCol = mongoose.connection.collection("academy_users");

  const [eventUsers, academyUsers] = await Promise.all([
    usersCol.find({}).toArray(),
    academyCol.find({}).toArray(),
  ]);

  const eventByEmail = new Map();
  for (const u of eventUsers) {
    if (u.email) eventByEmail.set(String(u.email).toLowerCase().trim(), u);
  }

  const academyByEmail = new Map();
  for (const u of academyUsers) {
    if (u.email) academyByEmail.set(String(u.email).toLowerCase().trim(), u);
  }

  let createdInAcademy = 0;
  let createdInEvents = 0;
  let roleUpgrades = 0;

  // 1. Ensure every Event & Space user has a matching Innovation Academy record
  for (const [email, evUser] of eventByEmail.entries()) {
    const acadUser = academyByEmail.get(email);
    const targetAcademyRole = mapEventRoleToAcademy(evUser.role);
    if (!acadUser) {
      createdInAcademy++;
      console.log(`  [+ academy_users] ${email} (role: ${targetAcademyRole})`);
      if (APPLY) {
        await academyCol.insertOne({
          name: evUser.name || email.split("@")[0],
          email,
          password: evUser.password,
          phone: evUser.contactNumber || "",
          organization: evUser.branch || "",
          bio: "",
          avatar: evUser.avatar || "",
          role: targetAcademyRole,
          createdAt: evUser.createdAt || new Date(),
          updatedAt: new Date(),
        });
      }
    } else if (isAdminRole(evUser.role) && acadUser.role !== "admin") {
      roleUpgrades++;
      console.log(`  [~ academy_users role] ${email}: ${acadUser.role} -> admin`);
      if (APPLY) {
        await academyCol.updateOne({ _id: acadUser._id }, { $set: { role: "admin", updatedAt: new Date() } });
      }
    }
  }

  // 2. Ensure every Innovation Academy user has a matching Event & Space record
  for (const [email, acadUser] of academyByEmail.entries()) {
    const evUser = eventByEmail.get(email);
    const targetEventRole = mapAcademyRoleToEvent(acadUser.role);
    if (!evUser) {
      createdInEvents++;
      console.log(`  [+ users] ${email} (role: ${targetEventRole})`);
      if (APPLY) {
        await usersCol.insertOne({
          name: acadUser.name || email.split("@")[0],
          email,
          password: acadUser.password,
          contactNumber: acadUser.phone || "",
          avatar: acadUser.avatar || "",
          role: targetEventRole,
          branch: acadUser.organization || "TRACE Main Branch (Colombo)",
          permissions: [],
          tokenVersion: 0,
          mustChangePassword: false,
          createdAt: acadUser.createdAt || new Date(),
          updatedAt: new Date(),
        });
      }
    } else if (acadUser.role === "admin" && !isAdminRole(evUser.role)) {
      roleUpgrades++;
      console.log(`  [~ users role] ${email}: ${evUser.role} -> admin`);
      if (APPLY) {
        await usersCol.updateOne({ _id: evUser._id }, { $set: { role: "admin", updatedAt: new Date() } });
      }
    }
  }

  console.log("\n[migrateUsers] Summary:");
  console.log(`  Existing users:         ${eventUsers.length}`);
  console.log(`  Existing academy_users: ${academyUsers.length}`);
  console.log(`  To add in academy_users:${createdInAcademy}`);
  console.log(`  To add in users:        ${createdInEvents}`);
  console.log(`  Admin role alignments:  ${roleUpgrades}`);
  if (!APPLY) {
    console.log("\nDry run complete. Re-run with `--apply` to execute against a backed-up DB.");
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("[migrateUsers] Failed:", err);
  process.exit(1);
});
