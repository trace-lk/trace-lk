const { isProduction } = require("./config");
const logger = require("./logger");

let sentryClient = null;
let sentryInitialized = false;

// Keep correlation metadata only. Exception messages can include database values.
function sanitizeEvent(event) {
  const { event_id, timestamp, environment, release, level, extra } = event;
  return {
    event_id, timestamp, environment, release, level,
    message: "Backend request failed",
    extra: { requestId: extra?.requestId, method: extra?.method },
  };
}

function initErrorTracker() {
  if (sentryInitialized) return;
  sentryInitialized = true;

  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  try {
    // Optional peer integration: activates automatically if @sentry/node is installed and SENTRY_DSN is set
    const Sentry = require("@sentry/node");
    Sentry.init({
      dsn,
      sendDefaultPii: false,
      beforeSend: sanitizeEvent,
      beforeSendTransaction: () => null,
      environment: isProduction() ? "production" : (process.env.NODE_ENV || "development"),
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0.1),
    });
    sentryClient = Sentry;
    logger.info("Sentry error tracking initialized");
  } catch {
    logger.warn("SENTRY_DSN is set, but @sentry/node is not installed. Run `npm install @sentry/node` to enable Sentry reporting.");
  }
}

function captureException(err, context = {}) {
  if (!sentryInitialized) initErrorTracker();
  if (sentryClient) {
    sentryClient.captureException(err, { extra: context });
  }
}

module.exports = { initErrorTracker, captureException, sanitizeEvent };
