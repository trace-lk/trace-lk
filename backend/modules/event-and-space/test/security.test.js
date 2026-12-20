const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

process.env.JWT_SECRET = process.env.JWT_SECRET || "security-test-secret-0123456789abcdef";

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
