const path = require("path");
const { loadSharedEnv } = require("./common/env");
loadSharedEnv();

const { randomUUID } = require("node:crypto");
const logger = require("./common/logger");
const { initErrorTracker, captureException } = require("./common/errorTracker");

initErrorTracker();

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled Promise Rejection");
});

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught Exception");
});

const express = require("express");
const mongoose = require("mongoose");

const eventRoutes = require("./modules/event-and-space/route/eventRoutes");
const registrationRoutes = require("./modules/event-and-space/route/registrationRoutes");
const authRoutes = require("./modules/event-and-space/route/authRoutes");
const venueRoutes = require("./modules/event-and-space/route/venueRoutes");
const venueBookingRoutes = require("./modules/event-and-space/route/venueBookingRoutes");
const uploadRoutes = require("./modules/event-and-space/route/uploadRoutes");
const chatRoutes = require("./modules/event-and-space/route/chatRoutes");
const siteSettingRoutes = require("./modules/event-and-space/route/siteSettingRoutes");
const blogRoutes = require("./modules/Blog-Page/route/blogRoutes");

const { seedInitialEvents } = require("./modules/event-and-space/controllers/eventController");
const { seedAdminUser } = require("./modules/event-and-space/controllers/authController");
const { seedInitialVenues } = require("./modules/event-and-space/controllers/venueController");
const { seedInitialVenueBookings } = require("./modules/event-and-space/controllers/venueBookingController");

const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

const app = express();

// Trust reverse proxy headers (Render, Vercel, Cloudflare, AWS ALB) for accurate client IP identification in express-rate-limit
app.set("trust proxy", 1);

// Attach per-request correlation ID for structured log tracing
app.use((req, res, next) => {
  const incoming = req.headers["x-request-id"];
  const requestId =
    typeof incoming === "string" && /^[a-zA-Z0-9._-]{4,64}$/.test(incoming)
      ? incoming
      : randomUUID();
  req.id = requestId;
  req.log = logger.child({ requestId });
  res.setHeader("X-Request-Id", requestId);
  next();
});

// High Performance Gzip / Brotli response compression
app.use(compression());

// Explicit CORS origin allowlist check
const EXTRA_ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const ALLOWED_EXACT_ORIGINS = new Set([
  "https://www.traceprojects.org.lk",
  "https://traceprojects.org.lk",
  "https://www.trace.lk",
  "https://trace.lk",
  "https://www.tracesrilanka.lk",
  "https://tracesrilanka.lk",
  ...EXTRA_ALLOWED_ORIGINS,
]);

const isAllowedOrigin = (origin) => {
  if (!origin) return true; // Same-origin, server-to-server, or health probes
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }
  if (ALLOWED_EXACT_ORIGINS.has(origin)) {
    return true;
  }
  try {
    const parsed = new URL(origin);
    if (
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".traceprojects.org.lk") ||
        parsed.hostname.endsWith(".trace.lk") ||
        parsed.hostname.endsWith(".tracesrilanka.lk"))
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
};

// Security Headers with Helmet and explicit Content Security Policy allowlist
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          "https://res.cloudinary.com",
          "https://images.unsplash.com",
          "https://*.traceprojects.org.lk",
          "https://*.trace.lk",
          "https://*.onrender.com",
        ],
        mediaSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        frameSrc: ["'self'", "https://www.youtube.com", "https://www.youtube-nocookie.com"],
        connectSrc: [
          "'self'",
          "https://*.traceprojects.org.lk",
          "https://*.trace.lk",
          "https://*.onrender.com",
          "https://res.cloudinary.com",
        ],
        frameAncestors: ["'self'"],
        objectSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Enforced CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      const err = new Error("Not allowed by CORS");
      err.status = 403;
      return callback(err);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Origin", "X-Requested-With", "Content-Type", "Accept", "Authorization"],
  })
);

// Rate Limiters: global API limiter + stricter limiters for AI chat, contact, registrations, and bookings
// validate: { xForwardedForHeader: false, default: true } prevents express-rate-limit v7 validation errors on proxy setups (Render, Vercel)
const rateLimitCommonOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  // trust proxy is enabled above, so IPs come from X-Forwarded-For; silence both proxy-header validations
  validate: { xForwardedForHeader: false, forwardedHeader: false },
};

const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 2000,
  skip: (req) =>
    req.ip === "127.0.0.1" ||
    req.ip === "::1" ||
    req.ip === "::ffff:127.0.0.1",
  message: { success: false, message: "Too many requests from this IP, please try again later." },
  ...rateLimitCommonOptions,
});

const chatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Protect Gemini API quota/cost
  message: { success: false, message: "Too many chat requests. Please wait a few minutes before sending more messages." },
  ...rateLimitCommonOptions,
});

const submissionRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: { success: false, message: "Too many submissions from this IP, please try again after 15 minutes." },
  ...rateLimitCommonOptions,
});

app.use("/api", globalApiLimiter);

// Body Parser Middleware
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ limit: "12mb", extended: true }));

const tryConnect = async (uri) => {
  return mongoose.connect(uri, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 15000,
    socketTimeoutMS: 45000,
  });
};

// Serverless-friendly cached MongoDB connection helper (uses MONGO_URI from environment only)
let dbConnectionPromise = null;
let isConnecting = false;
let lastConnectAttempt = 0;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (dbConnectionPromise) return dbConnectionPromise;

  const primaryUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  const fallbackDirectUri = process.env.MONGO_DIRECT_URI;

  if (!primaryUri) {
    throw new Error("FATAL: MONGO_URI environment variable is required.");
  }

  dbConnectionPromise = (async () => {
    isConnecting = true;
    lastConnectAttempt = Date.now();
    try {
      await tryConnect(primaryUri);
      logger.info("Connected to MongoDB successfully!");
    } catch (err) {
      if (fallbackDirectUri && primaryUri !== fallbackDirectUri) {
        logger.warn({ err: err.message }, "Primary MongoDB URI failed. Retrying with MONGO_DIRECT_URI...");
        try {
          await tryConnect(fallbackDirectUri);
          logger.info("Connected to MongoDB successfully via MONGO_DIRECT_URI!");
        } catch (fallbackErr) {
          dbConnectionPromise = null;
          isConnecting = false;
          logger.error({ err: fallbackErr.message }, "MongoDB Connection Error");
          throw fallbackErr;
        }
      } else {
        dbConnectionPromise = null;
        isConnecting = false;
        logger.error({ err: err.message }, "MongoDB Connection Error");
        throw err;
      }
    }

    isConnecting = false;

    // Seed data asynchronously without crashing the server if an error occurs
    try {
      const academyModule = await import("./modules/Innovation-Academy/router.js");
      await Promise.allSettled([
        seedInitialEvents(),
        seedAdminUser(),
        seedInitialVenues(),
        seedInitialVenueBookings(),
        academyModule.seedAcademyIfNeeded ? academyModule.seedAcademyIfNeeded() : Promise.resolve(),
      ]);
    } catch (seedErr) {
      logger.warn({ err: seedErr.message }, "Database initial seed notice");
    }

    return mongoose.connection;
  })();

  return dbConnectionPromise;
};

// Non-blocking connection trigger with debouncing (avoids spamming reconnect attempts)
app.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1 && !isConnecting && (Date.now() - lastConnectAttempt > 10000)) {
    connectDB().catch(() => { });
  }
  next();
});

// Health & uptime endpoints (used by Render/monitoring probes)
const healthHandler = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    status: "ok",
    service: "TRACE Projects Unified Backend API",
    db: mongoose.connection.readyState === 1 ? "connected" : "connecting",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

// Unified Innovation Academy ESM Sub-Router (lazy-loaded once)
let academyRouterPromise = null;
const getAcademyRouter = () => {
  if (!academyRouterPromise) {
    academyRouterPromise = import("./modules/Innovation-Academy/router.js").then((m) => m.default);
  }
  return academyRouterPromise;
};

// Apply stricter rate limits on high-cost / public submission endpoints
app.use("/api/academy/contact", (req, res, next) =>
  req.method === "POST" ? submissionRateLimiter(req, res, next) : next()
);
app.use("/api/registrations", (req, res, next) =>
  req.method === "POST" ? submissionRateLimiter(req, res, next) : next()
);
app.use("/api/venue-bookings", (req, res, next) =>
  req.method === "POST" ? submissionRateLimiter(req, res, next) : next()
);

// API Routes (Unified: Event & Space + Innovation Academy)
app.use("/api/academy", async (req, res, next) => {
  try {
    const router = await getAcademyRouter();
    return router(req, res, next);
  } catch (err) {
    return next(err);
  }
});
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/venue-bookings", venueBookingRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/chat", chatRateLimiter, chatRoutes);
app.use("/api/settings", siteSettingRoutes);
app.use("/api/blogs", blogRoutes);

// Return JSON 404 for unhandled /api requests (Prevents returning HTML to API callers)
app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ success: false, message: `API endpoint ${req.originalUrl} not found` });
  }
  next();
});

const setUploadCorsHeaders = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  next();
};

// Academy uploads static handler (shares uploads folder)
const academyUploadsDir = process.env.VERCEL
  ? path.join("/tmp", "uploads")
  : path.join(__dirname, "uploads");
app.use(
  "/uploads/academy",
  setUploadCorsHeaders,
  express.static(academyUploadsDir, {
    maxAge: "7d",
    etag: true,
  })
);

// Dedicated static file handler for uploads with cross-origin headers and caching
app.use(
  "/uploads",
  setUploadCorsHeaders,
  express.static(path.join(__dirname, "public", "uploads"), {
    maxAge: "7d",
    etag: true,
  })
);

// If an image in /uploads is not found locally, fall back to hosted uploads in local dev; otherwise return 404 JSON
app.use("/uploads", (req, res) => {
  const isLocalHost = req.hostname === "localhost" || req.hostname === "127.0.0.1";
  if (isLocalHost && !process.env.RENDER && !process.env.VERCEL) {
    return res.redirect(302, `https://eventhub-kyn9.onrender.com${req.originalUrl}`);
  }
  return res.status(404).json({ success: false, message: "Upload file not found" });
});

// Serve static public files with 1-day browser caching
app.use(
  express.static(path.join(__dirname, "public"), {
    maxAge: "1d",
    etag: true,
  })
);

// Root / fallback API status response
app.use((req, res) => {
  res.json({
    success: true,
    service: "TRACE Projects Unified Backend API",
    endpoints: ["/api/events", "/api/venues", "/api/auth", "/api/academy/health"],
  });
});

// Central Express error handler
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const log = req.log || logger;
  log.error({ err, requestId: req.id, method: req.method, path: req.originalUrl, status }, "Unhandled Express error");
  if (status >= 500) {
    captureException(err, { requestId: req.id, method: req.method, path: req.originalUrl });
  }
  if (res.headersSent) return next(err);
  res.status(status).json({
    success: false,
    requestId: req.id,
    message:
      status >= 500 && process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Internal server error",
  });
});

app.connectDB = connectDB;
module.exports = app;

// Preserve backward compatibility when started directly via `node app.js` (e.g. Render)
if (require.main === module && !process.env.VERCEL) {
  require("./server").startServer(app);
}
