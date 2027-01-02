const { loadBackendEnv } = require("../src/shared/env");
const config = require("../src/shared/config");
const { mongo: { MongoClient } } = require("mongoose");

loadBackendEnv();
const env = { ...process.env, NODE_ENV: "production" };
const uris = [env.MONGO_URI || env.MONGODB_URI, env.MONGO_DIRECT_URI].filter(Boolean);
const options = { ...config.databaseOptions(env), maxPoolSize: 1, serverSelectionTimeoutMS: 5000 };
const checks = [
  ["production runtime", () => config.isProduction()],
  ["JWT key", () => config.jwtSecret(env)],
  ["token and cookie lifetimes", () => config.lifetimes(env)],
  ["explicit proxy policy", () => { config.proxyTrust(env); return true; }],
  ["administrator MFA key map", () => Object.keys(config.mfaKeys(env)).length > 0],
  ["browser origins", () => { config.validateOrigins(env); return true; }],
  ["MongoDB URI and TLS settings", () => {
    config.validateDatabase(env);
    return uris.every(uri => new MongoClient(uri, options).options.tls === true);
  }],
];

async function verifyDatabase(uri) {
  const client = new MongoClient(uri, options);
  try {
    await client.connect();
    const db = client.db();
    await db.command({ ping: 1 });
    const keys = config.mfaKeys(env);
    let missing = 0;
    let checked = 0;
    for (const [scope, collection] of [["events", "users"], ["academy", "academy_users"]]) {
      const admins = db.collection(collection).find({ role: { $in: ["admin", "super_admin", "branch_admin"] } },
        { projection: { _id: 1 }, maxTimeMS: 5000 });
      for await (const account of admins) {
        checked++;
        if (!keys[scope + ":" + account._id]) missing++;
      }
    }
    console.log("Administrator accounts checked", checked, "without a configured key", missing);
    if (!checked || missing) throw new Error();
  } finally {
    await client.close();
  }
}

async function main() {
  for (const [name, validate] of checks) {
    let ok = false;
    try { ok = Boolean(validate()); } catch { /* Do not log settings or driver errors. */ }
    console.log(ok ? "PASS" : "FAIL", name);
    if (!ok) process.exitCode = 1;
  }
  if (!process.argv.includes("--database") || process.exitCode) {
    console.log("NOT TESTED  Database connection and administrator enrollment coverage");
    return;
  }
  for (const uri of uris) await verifyDatabase(uri);
  console.log("PASS  TLS database connectivity and administrator key coverage");
}

main().catch(() => {
  console.error("FAIL  Database connectivity or administrator enrollment coverage");
  process.exitCode = 1;
});
