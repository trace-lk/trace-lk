const path = require("path");

const loadBackendEnv = () => {
  if (process.env.NODE_TEST_CONTEXT) return;
  require("dotenv").config({ quiet: true, path: path.resolve(__dirname, "..", "..", ".env") });
};

module.exports = { loadSharedEnv: loadBackendEnv, loadBackendEnv };
