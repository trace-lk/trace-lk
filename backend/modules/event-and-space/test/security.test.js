const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

process.env.JWT_SECRET = process.env.JWT_SECRET || "security-test-secret-0123456789abcdef";

// Keep test requests from connecting to or seeding a database from the local .env.
process.env.MONGO_URI = "";
process.env.MONGODB_URI = "";
process.env.MONGO_DIRECT_URI = "";

const app = require("../../../app");

async function withServer(fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("health endpoint responds 200 and includes X-Request-Id correlation header", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/health`, {
      headers: { "X-Request-Id": "req-test-1234" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-request-id"), "req-test-1234");
    const body = await res.json();
    assert.equal(body.status, "ok");

    const resAuto = await fetch(`${base}/health`);
    assert.ok(resAuto.headers.get("x-request-id"));
  });
});

test("CORS allows exact TRACE origins and HTTPS subdomains, rejects *.vercel.app and HTTP subdomains with 403", async () => {
  await withServer(async (base) => {
    const okExact = await fetch(`${base}/api/health`, {
      headers: { Origin: "https://www.traceprojects.org.lk" },
    });
    assert.equal(okExact.status, 200);
    assert.equal(okExact.headers.get("access-control-allow-origin"), "https://www.traceprojects.org.lk");

    const okSub = await fetch(`${base}/api/health`, {
      headers: { Origin: "https://portal.trace.lk" },
    });
    assert.equal(okSub.status, 200);
    assert.equal(okSub.headers.get("access-control-allow-origin"), "https://portal.trace.lk");

    const blockedVercel = await fetch(`${base}/api/health`, {
      headers: { Origin: "https://untrusted-preview.vercel.app" },
    });
    assert.equal(blockedVercel.status, 403);
    assert.equal(blockedVercel.headers.get("access-control-allow-origin"), null);

    const blockedHttp = await fetch(`${base}/api/health`, {
      headers: { Origin: "http://sub.trace.lk" },
    });
    assert.equal(blockedHttp.status, 403);
  });
});

test("global rate limiter cannot be bypassed with an arbitrary Authorization header", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/health`, {
      headers: {
        "X-Forwarded-For": "198.51.100.77",
        Authorization: "Bearer spoofed-token",
      },
    });
    assert.equal(res.status, 200);
    assert.ok(res.headers.get("ratelimit-limit"), "Expected RateLimit-Limit header to be enforced");
  });
});

test("protected endpoints reject invalid tokens with 401", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/blogs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer invalid.jwt.token",
      },
      body: JSON.stringify({ title: "Unauthorized" }),
    });
    assert.equal(res.status, 401);
  });
});

test("securityUtils escapes HTML, escapes regex metacharacters, hashes OTPs safely, and filters mass-assignment fields", () => {
  const {
    escapeHtml,
    escapeRegex,
    generateSecureOtp,
    hashOtp,
    verifyHashedOtp,
    pickFields,
    safeErrorDetail,
  } = require("../../../common/securityUtils");

  assert.equal(escapeHtml(`<img src="x" onerror='alert(1)'> &`), "&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt; &amp;");
  assert.equal(escapeRegex("a+b*(c)?[d]^$", 50), "a\\+b\\*\\(c\\)\\?\\[d\\]\\^\\$");
  assert.equal(escapeRegex("a".repeat(200), 10).length, 10);

  const otp = generateSecureOtp();
  assert.match(otp, /^\d{6}$/);
  const digest = hashOtp(otp);
  assert.notEqual(digest, otp);
  assert.equal(verifyHashedOtp(otp, digest), true);
  assert.equal(verifyHashedOtp("000000", digest), false);

  const filtered = pickFields(
    { title: "Tech Summit", registeredCount: 9999, role: "super_admin", _id: "evil" },
    ["title", "description"]
  );
  assert.deepEqual(filtered, { title: "Tech Summit" });

  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    assert.equal(safeErrorDetail(new Error("internal stack detail")), undefined);
    process.env.NODE_ENV = "test";
    assert.equal(safeErrorDetail(new Error("debug detail")), "debug detail");
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

test("RBAC middleware blocks regular user from admin routes and blocks branch_admin from admin-only routes", () => {
  const { authorize } = require("../../../common/middleware/authMiddleware");
  const eventAdminGuard = authorize("admin", "super_admin", "branch_admin");
  const superAdminGuard = authorize("admin", "super_admin");

  const runGuard = (guard, role) => {
    let statusCode = 200;
    let passed = false;
    guard(
      { user: { role }, method: "POST", originalUrl: "/api/events", ip: "127.0.0.1" },
      {
        status(code) {
          statusCode = code;
          return this;
        },
        json() {
          return this;
        },
      },
      () => {
        passed = true;
      }
    );
    return { statusCode, passed };
  };

  assert.deepEqual(runGuard(eventAdminGuard, "user"), { statusCode: 403, passed: false });
  assert.deepEqual(runGuard(eventAdminGuard, "admin"), { statusCode: 200, passed: true });
  assert.deepEqual(runGuard(superAdminGuard, "branch_admin"), { statusCode: 403, passed: false });
  assert.deepEqual(runGuard(superAdminGuard, "super_admin"), { statusCode: 200, passed: true });
});

test("event, upload, and user-admin routes enforce strict RBAC roles", () => {
  const eventRouter = require("../route/eventRoutes");
  const uploadRouter = require("../route/uploadRoutes");
  const authRouter = require("../route/authRoutes");

  const getRouteStack = (router, path, method) => {
    const layer = router.stack.find(
      (l) => l.route && l.route.path === path && l.route.methods[method]
    );
    assert.ok(layer, `Expected ${method.toUpperCase()} ${path} route`);
    return layer.route.stack;
  };

  // Verify authorize middleware on POST/PUT /api/events rejects role 'user'
  const runAuthLayer = (routeStack, role) => {
    // authorize middleware is the 2nd handler (after protect)
    const authMw = routeStack[1].handle;
    let statusCode = 200;
    let passed = false;
    authMw(
      { user: { role }, method: "POST", originalUrl: "/test", ip: "127.0.0.1" },
      {
        status(code) {
          statusCode = code;
          return this;
        },
        json() {
          return this;
        },
      },
      () => {
        passed = true;
      }
    );
    return { statusCode, passed };
  };

  assert.equal(runAuthLayer(getRouteStack(eventRouter, "/", "post"), "user").statusCode, 403);
  assert.equal(runAuthLayer(getRouteStack(eventRouter, "/:id", "put"), "user").statusCode, 403);
  assert.equal(runAuthLayer(getRouteStack(uploadRouter, "/", "post"), "user").statusCode, 403);
  assert.equal(runAuthLayer(getRouteStack(uploadRouter, "/gallery", "post"), "user").statusCode, 403);
  assert.equal(runAuthLayer(getRouteStack(authRouter, "/users/:id", "put"), "branch_admin").statusCode, 403);
});

test("Academy upload filter rejects SVG XSS and spoofed HTML extensions while allowing PNG/WebP", async () => {
  const { upload } = await import("../../Innovation-Academy/middleware/upload.js");
  const runFilter = (file) =>
    new Promise((resolve) => {
      upload.fileFilter({}, file, (err, ok) => resolve({ err, ok }));
    });

  const svgRes = await runFilter({ originalname: "payload.svg", mimetype: "image/svg+xml" });
  assert.ok(svgRes.err, "SVG uploads must be rejected");

  const spoofedHtml = await runFilter({ originalname: "exploit.html", mimetype: "image/png" });
  assert.ok(spoofedHtml.err, "HTML extension with spoofed image MIME must be rejected");

  const validPng = await runFilter({ originalname: "banner.png", mimetype: "image/png" });
  assert.equal(validPng.err, null);
  assert.equal(validPng.ok, true);
});

test("Academy IDOR guards prevent cross-user notification mutation and contact-thread replies", async () => {
  const { mockStore } = await import("../../Innovation-Academy/config/mockStore.js");
  const { markNotificationRead } = await import("../../Innovation-Academy/controllers/userController.js");
  const { participantReplyContactMessage } = await import("../../Innovation-Academy/controllers/contactController.js");

  mockStore.notifications.push({
    _id: "notif-victim-1",
    userId: "victim-user-id",
    title: "Private Admin Reply",
    read: false,
  });
  mockStore.contactMessages.push({
    _id: "contact-victim-1",
    userId: "victim-user-id",
    name: "Victim",
    email: "victim@example.com",
    message: "Private inquiry",
    conversation: [],
  });

  const runController = async (fn, req) => {
    let statusCode = 200;
    let body = null;
    await fn(
      req,
      {
        status(code) {
          statusCode = code;
          return this;
        },
        json(payload) {
          body = payload;
          return this;
        },
      },
      (err) => {
        if (err) throw err;
      }
    );
    return { statusCode, body };
  };

  const notifRes = await runController(markNotificationRead, {
    params: { id: "notif-victim-1" },
    user: { id: "attacker-user-id", email: "attacker@example.com", role: "participant" },
  });
  assert.equal(notifRes.statusCode, 403);

  const contactRes = await runController(participantReplyContactMessage, {
    params: { id: "contact-victim-1" },
    body: { replyMessage: "Unauthorized read/write probe" },
    user: { id: "attacker-user-id", name: "Attacker", email: "attacker@example.com", role: "participant" },
  });
  assert.equal(contactRes.statusCode, 403);
});

test("Academy auth fails closed with 503 in production when database is disconnected", async () => {
  const { login } = await import("../../Innovation-Academy/controllers/authController.js");
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    let statusCode = 200;
    await login(
      { body: { email: "admin@trace.lk", password: "anypassword" }, ip: "127.0.0.1" },
      {
        status(code) {
          statusCode = code;
          return this;
        },
        json() {
          return this;
        },
      },
      () => {}
    );
    assert.equal(statusCode, 503);
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

test("uploads routes enforce nosniff and sandbox CSP headers", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/uploads/nonexistent-security-probe.png`, {
      redirect: "manual",
    });
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("content-security-policy"), "default-src 'none'; sandbox");
  });
});
