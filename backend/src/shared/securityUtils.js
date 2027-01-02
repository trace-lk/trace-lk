const { isProduction } = require("./config");
const crypto = require("node:crypto");

/**
 * Escape HTML special characters to prevent HTML injection and XSS in
 * email templates and printable HTML documents.
 */
function escapeHtml(value = "") {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escape RegExp metacharacters and cap length to prevent NoSQL regex injection / ReDoS.
 */
function escapeRegex(value = "", maxLength = 120) {
  const str = String(value ?? "").trim().slice(0, maxLength);
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Generate a cryptographically secure 6-digit numeric OTP code.
 */
function generateSecureOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Hash an OTP code using SHA-256 before persisting in MongoDB.
 */
function hashOtp(code) {
  return crypto.createHash("sha256").update(String(code ?? "").trim()).digest("hex");
}

/**
 * Constant-time verification of a plaintext OTP against its SHA-256 hex digest.
 */
function verifyHashedOtp(inputCode, storedHash) {
  if (!inputCode || !storedHash || typeof storedHash !== "string") return false;
  const candidate = hashOtp(inputCode);
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Pick only allowlisted properties from an untrusted request body to prevent mass assignment.
 */
function pickFields(source, allowedFields) {
  const result = {};
  if (!source || typeof source !== "object") return result;
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      result[field] = source[field];
    }
  }
  return result;
}

/**
 * Avoid leaking internal error details in production responses.
 */
function safeErrorDetail(error) {
  if (isProduction()) return undefined;
  return error?.message;
}

module.exports = {
  escapeHtml,
  escapeRegex,
  generateSecureOtp,
  hashOtp,
  verifyHashedOtp,
  pickFields,
  safeErrorDetail,
};
