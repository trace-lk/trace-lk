const logger = require("./common/logger");

let activeServer = null;

function startServer(expressApp) {
  if (activeServer) return activeServer;

  const targetApp = expressApp || require("./app");
  const PORT = process.env.EVENTS_PORT || process.env.PORT || 5000;
  const server = targetApp.listen(PORT, () => {
    logger.info({ port: PORT }, `Server running on port ${PORT}`);
  });
  server.timeout = 300000; // 5 minutes timeout
  server.keepAliveTimeout = 65000;
  activeServer = server;

  if (typeof targetApp.connectDB === "function") {
    targetApp.connectDB().catch((err) => logger.warn({ err: err.message }, "MongoDB initial connection error"));
  }

  // Automatic 5-minute self-ping on Render free tier to prevent cold-start spin-down
  const keepAliveUrl =
    process.env.KEEP_ALIVE_URL ||
    (process.env.RENDER_EXTERNAL_URL ? `${process.env.RENDER_EXTERNAL_URL.replace(/\/$/, "")}/health` : null);
  let pingTimer = null;
  if (keepAliveUrl) {
    pingTimer = setInterval(() => {
      fetch(keepAliveUrl).catch(() => {});
    }, 5 * 60 * 1000);
    if (typeof pingTimer.unref === "function") {
      pingTimer.unref();
    }
  }

  const shutdown = (signal) => {
    logger.info({ signal }, "Shutting down server gracefully");
    if (pingTimer) clearInterval(pingTimer);
    server.close(() => process.exit(0));
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  return server;
}

if (require.main === module && !process.env.VERCEL) {
  startServer();
}

module.exports = { startServer };
