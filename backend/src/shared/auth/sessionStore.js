const mongoose = require("mongoose");
const { isProduction } = require("../config");

// Only the disconnected development demo uses process-local storage.
// A production database outage must never create a second source of sessions.
const demo = new Map();
function collection() {
  if (mongoose.connection.readyState === 1) return mongoose.connection.collection("auth_sessions");
  if (isProduction()) throw Object.assign(new Error("Session store unavailable"), { status: 503 });
  for (const [id, record] of demo) if (record.expiresAt <= new Date()) demo.delete(id);
  return null;
}

async function ensureIndexes() {
  const db = collection();
  if (!db) return;
  await db.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await db.createIndex({ scope: 1, userId: 1, createdAt: -1 });
}

function matches(record, fields) {
  return record && Object.entries(fields).every(([key, value]) => record[key] === value);
}

async function create(record) {
  const db = collection();
  if (db) return db.insertOne(record);
  if (demo.size >= 10000) throw new Error("Demo session capacity exceeded");
  demo.set(record._id, record);
}

async function active(filter) {
  const db = collection();
  if (db) return Boolean(await db.findOne({ ...filter, expiresAt: { $gt: new Date() } }, { projection: { _id: 1 } }));
  return Boolean(matches(demo.get(filter._id), filter));
}

// The hash comparison and replacement must be one conditional database write.
async function rotate(filter, changes) {
  const db = collection();
  if (db) {
    const result = await db.updateOne({ ...filter, expiresAt: { $gt: new Date() } }, { $set: changes });
    return result.matchedCount === 1;
  }
  const record = demo.get(filter._id);
  if (!matches(record, filter)) return false;
  Object.assign(record, changes);
  return true;
}

async function revoke(filter) {
  const db = collection();
  if (db) return (await db.deleteMany(filter)).deletedCount;
  let count = 0;
  for (const [id, record] of demo) {
    if (matches(record, filter)) {
      demo.delete(id);
      count++;
    }
  }
  return count;
}

async function list(filter) {
  const db = collection();
  if (db) return db.find({ ...filter, expiresAt: { $gt: new Date() } },
    { projection: { device: 1, createdAt: 1, lastRefreshAt: 1, expiresAt: 1 } }).sort({ createdAt: -1 }).limit(100).toArray();
  return [...demo.values()].filter(record => matches(record, filter)).reverse().slice(0, 100);
}

// Shared by all instances. MongoDB's unique _id serializes attempts and code use.
async function claim(key, max, expiresAt) {
  const db = collection();
  if (db) {
    try {
      await db.updateOne({ _id: key, attempts: { $lt: max } },
        { $inc: { attempts: 1 }, $setOnInsert: { expiresAt } }, { upsert: true });
      return true;
    } catch (error) {
      if (error.code === 11000) return false;
      throw error;
    }
  }
  const record = demo.get(key) || { attempts: 0, expiresAt };
  if (record.attempts >= max) return false;
  record.attempts++;
  demo.set(key, record);
  return true;
}

module.exports = { ensureIndexes, create, active, rotate, revoke, list, claim };
