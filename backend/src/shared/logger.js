const { isProduction } = require("./config");
const pino = require("pino");

const privateFields = [
  "mfaCode", "ADMIN_TOTP_KEYS", "JWT_SECRET", "password", "currentPassword", "newPassword", "secret", "token", "accessToken",
  "refreshToken", "authorization", "cookie", "otp", "code", "email", "to", "subject",
  "previewUrl", "body", "query", "headers", "err", "error", "path", "ip", "resetPasswordCode", "resetPasswordOtp",
];

const logger = pino({
  redact: {
    paths: privateFields.flatMap(field => [field, "*." + field]),
    censor: "[Redacted]",
  },
  level: process.env.LOG_LEVEL || (isProduction() ? "info" : "debug"),
  base: { service: "trace-unified-backend" },
  timestamp: pino.stdTimeFunctions.isoTime,
});

module.exports = logger;
