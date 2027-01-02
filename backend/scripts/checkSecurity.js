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
    console.log("NOT TESTED  Database connection");
    return;
  }
  for (const uri of uris) await verifyDatabase(uri);
  console.log("PASS  TLS database connectivity");
}

main().catch(() => {
  console.error("FAIL  Database connectivity");
  process.exitCode = 1;
});
