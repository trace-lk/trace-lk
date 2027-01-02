const path = require("path");
const { loadSharedEnv } = require("./shared/env");
loadSharedEnv();
const { validateEnvironment, isProduction, databaseOptions } = require("./shared/config");
const config = validateEnvironment();

const { randomUUID } = require("node:crypto");
const logger = require("./shared/logger");
const { initErrorTracker, captureException } = require("./shared/errorTracker");

initErrorTracker();

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled Promise Rejection");
});

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught Exception");
});

const express = require("express");
const mongoose = require("mongoose");

const eventRoutes = require("./modules/events/routes/eventRoutes");
const registrationRoutes = require("./modules/events/routes/registrationRoutes");
const authRoutes = require("./modules/events/routes/authRoutes");
const venueRoutes = require("./modules/events/routes/venueRoutes");
const venueBookingRoutes = require("./modules/events/routes/venueBookingRoutes");
const uploadRoutes = require("./modules/events/routes/uploadRoutes");
const chatRoutes = require("./modules/events/routes/chatRoutes");
const siteSettingRoutes = require("./modules/events/routes/siteSettingRoutes");
const blogRoutes = require("./modules/blog/routes/blogRoutes");
const researchDirectoryRoutes = require("./modules/research-directory/routes/researchDirectoryRoutes");

const { seedInitialEvents } = require("./modules/events/controllers/eventController");
const { seedAdminUser } = require("./modules/events/controllers/authController");
const { seedInitialVenues } = require("./modules/events/controllers/venueController");
const { seedInitialVenueBookings } = require("./modules/events/controllers/venueBookingController");

const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

const { router: academyRouter, seedAcademyIfNeeded } = require("./modules/academy/router");
const app = express();

app.set("trust proxy", config.trustProxy);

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

const { isAllowedOrigin, browserPolicy } = require("./shared/middleware/browserPolicy");

// Security Headers with Helmet and explicit Content Security Policy allowlist
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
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
          "https://eventhub-kyn9.onrender.com",
        ],
        mediaSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        frameSrc: ["'self'", "https://www.youtube.com", "https://www.youtube-nocookie.com"],
        connectSrc: ["'self'", "https://api.traceprojects.org.lk", "https://eventhub-kyn9.onrender.com", "https://res.cloudinary.com"],
        frameAncestors: ["'self'"],
        objectSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use("/api", browserPolicy);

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
const rateLimitCommonOptions = {
  standardHeaders: true,
  legacyHeaders: false,
};

const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 2000,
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

// Select exactly one parser. Multipart uploads keep their separate Multer limits.
const parsers = {};
for (const limit of ["16kb", "64kb", "256kb", "12mb"]) {
  parsers[limit] = [
    express.json({ limit, inflate: false }),
    express.urlencoded({ limit, extended: false, parameterLimit: 100, inflate: false }),
  ];
}
app.use("/api", (req, res, next) => {
  let limit = "64kb";
  if (/^\/(?:academy\/)?auth(?:\/|$)/i.test(req.path)) limit = "16kb";
  if (/^\/chat\/message\/?$/i.test(req.path)) limit = "256kb";
  if (["POST", "PUT", "PATCH"].includes(req.method) &&
      /^\/(?:(?:academy\/)?auth\/profile|auth\/users\/[^/]+|(?:events|venues|blogs|academy\/(?:programs|facilitators|workshops))(?:\/[^/]+)?|settings\/(?:hero|content\/[^/]+))\/?$/i.test(req.path)) {
    limit = "12mb";
  }
  const [json, form] = parsers[limit];
  return json(req, res, error => error ? next(error) : form(req, res, next));
});
app.use("/api", require("./shared/middleware/validateRequest").validateRequest);

const tryConnect = async (uri) => {
  return mongoose.connect(uri, {
    ...databaseOptions(),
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

    await require("./shared/auth/sessionStore").ensureIndexes().catch(() => {
      logger.error({ event: "session_index_failure" }, "Session indexes require database administrator attention");
    });

    // Seed data asynchronously without crashing the server if an error occurs
    try {
      await Promise.allSettled([
        seedInitialEvents(),
        seedAdminUser(),
        seedInitialVenues(),
        seedInitialVenueBookings(),
        seedAcademyIfNeeded(),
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
// Public demo data and mock writes are development-only.
app.use("/api/academy", (req, res, next) => {
  const deployed = isProduction();
  if (deployed && mongoose.connection.readyState !== 1 &&
      !["/", "/health", "/auth/logout"].includes(req.path.toLowerCase())) {
    return res.status(503).json({ success: false, message: "Service temporarily unavailable" });
  }
  next();
}, academyRouter);
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/venue-bookings", venueBookingRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/chat", chatRateLimiter, chatRoutes);
app.use("/api/settings", siteSettingRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/research-directory", researchDirectoryRoutes);

// Return JSON 404 for unhandled /api requests (Prevents returning HTML to API callers)
app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ success: false, message: "API endpoint not found" });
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

const { academyUploads, eventUploads, legacyAcademy, legacyEvents } = require("./shared/storage");
for (const [url, directory] of [
  ["/uploads/academy", academyUploads],
  ["/uploads/academy", legacyAcademy],
  ["/uploads", eventUploads],
  ["/uploads", legacyEvents],
]) {
  app.use(url, setUploadCorsHeaders, express.static(directory, { maxAge: "7d", etag: true }));
}

// If an image in /uploads is not found locally, fall back to hosted uploads in local dev; otherwise return 404 JSON
app.use("/uploads", (req, res) => {
  const isLocalHost = req.hostname === "localhost" || req.hostname === "127.0.0.1";
  if (isLocalHost && !isProduction()) {
    return res.redirect(302, `https://eventhub-kyn9.onrender.com${req.originalUrl}`);
  }
  return res.status(404).json({ success: false, message: "Upload file not found" });
});

app.use("/api", (req, res) => {
  if (req.path === "/") return res.json({ success: true, service: "TRACE Projects Unified Backend API" });
  return res.status(404).json({ success: false, message: "API route not found", requestId: req.id });
});

// Serve static public files with 1-day browser caching
app.use(
  express.static(path.join(__dirname, "..", "public"), {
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
  const code = err.code === 11000 ? 409 :
    ["CastError", "ValidationError"].includes(err.name) ? 400 : err.status || err.statusCode;
  const status = Number.isInteger(code) && code >= 400 && code < 600 ? code : 500;
  const log = req.log || logger;
  log.error({ requestId: req.id, method: req.method, status }, "Unhandled Express error");
  if (status >= 500) {
    captureException(err, { requestId: req.id, method: req.method });
  }
  if (res.headersSent) return next(err);
  res.status(status).json({
    success: false,
    requestId: req.id,
    message: status >= 500 ? "Internal server error" :
      status === 409 ? "Record already exists" :
      status === 413 ? "Request too large" : "Request rejected",
  });
});

app.connectDB = connectDB;
module.exports = app;
