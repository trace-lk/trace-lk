const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");

Object.assign(process.env, {
  NODE_ENV: "test", JWT_SECRET: randomUUID(), MONGO_URI: "", MONGODB_URI: "",
  MONGO_DIRECT_URI: "", SENTRY_DSN: "", EMAIL_USER: "", EMAIL_PASS: "",
  RENDER: "", VERCEL: "", CORS_ORIGINS: "",
  CLOUDINARY_URL: "", CLOUDINARY_CLOUD_NAME: "", CLOUDINARY_API_KEY: "", CLOUDINARY_API_SECRET: "",
});

const app = require("../../../app");
const User = require("../models/User");
const Event = require("../models/Event");
const Venue = require("../models/Venue");
const Registration = require("../models/Registration");
const VenueBooking = require("../models/VenueBooking");
const { getEventsCache } = require("../controllers/eventController");
const { device } = require("./sessionFixture");
const { mockStore } = require("../../academy/config/mockStore");
const { sanitizeEvent } = require("../../../shared/errorTracker");
const { escapeRegex } = require("../../../shared/securityUtils");
const schemas = require("../../../shared/validation/requests");
const { venueBookingCreateSchema } = require("../../../shared/validation/schemas");
const id = "507f1f77bcf86cd799439011";
const email = "member@example.invalid";
const branch = "North";
const event = { title: "Demo", time: "10 AM", date: "2030-01-02", description: "Demo", location: "Hall" };

async function start(t, user = {}) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  t.mock.method(User, "findById", () => ({
    select: () => ({ maxTimeMS: async () => ({ _id: id, email, ...user }) }),
  }));
  return async (path, method = "GET", body, audience = "events") => {
    const headers = { "Content-Type": "application/json" };
    if (audience) headers.authorization = "Bearer " + await device(id, user.role, audience);
    return fetch("http://127.0.0.1:" + server.address().port + "/api/" + path, {
      headers, method, body: typeof body === "string" ? body : JSON.stringify(body),
    });
  };
}

test("API rejects malformed JSON, nested operators and repeated parameters safely", async t => {
  const request = await start(t);
  for (const body of ['{"private":', { email: { $eq: email } }, { nested: [{ "a.b": true }] },
    { email, password: ["private"] }, [{ email }]]) {
    const response = await request("auth/login", "POST", body, null);
    assert.equal(response.status, 400);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.doesNotMatch(await response.text(), /private|stack|SyntaxError/);
  }
  assert.equal((await request("events?page=1&page=2")).status, 400);
  assert.equal((await request("unknown")).status, 404);
  assert.equal((await request("research-directory/cache/refresh", "POST", {}, null)).status, 401);
});

test("accepted form fields survive and unsafe values are rejected", () => {
  assert.deepEqual(schemas.eventCreate.parse({ ...event, createdBy: "other", registeredCount: 99 }), event);
  assert.equal(schemas.eventUpdate.safeParse({ socialLinks: { twitter: "javascript:void(0)" } }).success, false);
  assert.equal(schemas.eventUpdate.safeParse({ coverImage: "data:image/png;base64,YWJj" }).success, false);
  assert.equal(schemas.venueCreate.safeParse({ name: "Hall", address: "Main", capacity: "Custom Setup" }).success, true);
  assert.equal(schemas.venueUpdate.safeParse({ capacity: {} }).success, false);
  assert.equal(schemas.adminEdit.safeParse({ permissions: ["super_admin"] }).success, false);
  assert.deepEqual(schemas.programUpdate.parse({ title: "Test", _id: id, updatedAt: "test" }), { title: "Test" });
  assert.equal(venueBookingCreateSchema.safeParse({
    name: "Guest", email, phone: "0771234567", venueName: "Hall",
    eventTitle: "Demo", eventDate: event.date, guests: true,
  }).success, false);
  assert.equal(new RegExp(escapeRegex("A+B")).test("AAAB"), false);
});

test("branch permissions, assigned records and central administration are independent", async t => {
  const user = { role: "branch_admin", branch, permissions: [] };
  const request = await start(t, user);
  for (const path of ["auth/users", "registrations", "venue-bookings", "events/manage/list"]) {
    assert.equal((await request(path)).status, 403);
  }
  assert.equal((await request("settings/hero", "PUT", {})).status, 403);
  user.permissions = ["manage_spaces"];
  let filter;
  t.mock.method(Venue, "findOneAndDelete", async query => {
    filter = query;
    return query.branch === branch ? null : { _id: id };
  });
  assert.equal((await request("venues/" + id, "DELETE")).status, 404);
  assert.deepEqual(filter, { _id: id, branch });
  assert.equal((await request("venues/" + id, "PUT", { branch: "South" })).status, 403);
  user.branch = "";
  assert.equal((await request("venues/" + id, "DELETE")).status, 403);
  user.role = "admin";
  assert.equal((await request("venues/" + id, "DELETE")).status, 200);
  assert.deepEqual(filter, { _id: id });
});

test("registration and booking mutations apply the branch or account in their database filter", async t => {
  const user = { role: "branch_admin", branch, permissions: ["manage_registrations", "manage_spaces"] };
  const request = await start(t, user);
  let registration, booking, scope;
  t.mock.method(Event, "distinct", async (_, query) => { scope = query; return [id]; });
  t.mock.method(Registration, "findOneAndDelete", async query => { registration = query; return null; });
  t.mock.method(VenueBooking, "findOneAndDelete", async query => { booking = query; return null; });
  assert.equal((await request("registrations/" + id, "DELETE")).status, 404);
  assert.deepEqual(scope, { branch });
  assert.deepEqual(registration, { _id: id, eventId: { $in: [id] } });
  assert.equal((await request("venue-bookings/TEST", "DELETE")).status, 404);
  assert.deepEqual(booking, { bookingRef: "TEST", branch });
  user.role = "user";
  assert.equal((await request("registrations/" + id, "DELETE")).status, 404);
  assert.deepEqual(registration, { _id: id, email });
  assert.equal((await request("registrations/user/other@example.invalid")).status, 403);
});

test("draft event reads use protected management endpoints and bypass public caches", async t => {
  const request = await start(t, { role: "branch_admin", branch, permissions: ["manage_events"] });
  const draft = { ...event, _id: id, branch, status: "draft" };
  let filter;
  t.mock.method(Event, "findOne", query => {
    filter = query;
    return { lean: () => ({ maxTimeMS: async () => query.branch === branch ? draft : null }) };
  });
  assert.equal((await request("events/" + id, "GET", undefined, null)).status, 404);
  assert.deepEqual(filter.status, { $ne: "draft" });
  assert.equal((await request("events/manage/list", "GET", undefined, null)).status, 401);
  const response = await request("events/manage/item/" + id);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.deepEqual(filter, { _id: id, branch });
  assert.equal((await response.json()).data.status, "draft");
  assert.equal(getEventsCache().length, 0);
});

test("failed writes leave cache intact and do not cascade deletion or return database errors", async t => {
  const request = await start(t, { role: "admin" });
  const fail = async () => { throw new Error("private database value"); };
  t.mock.method(Event.prototype, "save", fail);
  t.mock.method(Venue.prototype, "save", fail);
  t.mock.method(Event, "findOneAndDelete", fail);
  const cascade = t.mock.method(Registration, "deleteMany", async () => {});
  for (const [path, method, body] of [
    ["events", "POST", event], ["events/" + id, "DELETE"],
    ["venues", "POST", { name: "Demo", address: "Hall", capacity: 10 }],
  ]) {
    const response = await request(path, method, body);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      success: false, requestId: response.headers.get("x-request-id"), message: "Internal server error",
    });
  }
  assert.equal(getEventsCache().length, 0);
  assert.equal(cascade.mock.callCount(), 0);
});

test("a guest cannot claim another account's conversation through the contact form", async t => {
  const request = await start(t);
  const before = mockStore.contactMessages.slice();
  t.after(() => mockStore.contactMessages.splice(0, mockStore.contactMessages.length, ...before));
  mockStore.contactMessages.unshift({ userId: id, email, message: "private history" });
  const response = await request("academy/contact", "POST", { userId: id, email, name: "Guest", message: "Hi" }, null);
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.equal(result.data.userId, null);
  assert.doesNotMatch(JSON.stringify(result), /private history/);
});

test("production cannot fall back to mock contact storage and telemetry omits request content", async t => {
  const request = await start(t);
  process.env.NODE_ENV = "production";
  t.after(() => { process.env.NODE_ENV = "test"; });
  assert.equal((await request("academy/contact", "POST", { name: "Guest", email, message: "Hi" }, null)).status, 503);
  const safe = sanitizeEvent({ message: email, request: { data: email }, extra: { requestId: id, path: email },
    user: { email }, breadcrumbs: [{ email }], exception: { values: [{ value: email }] } });
  assert.equal(JSON.stringify(safe).includes(email), false);
  assert.equal(safe.extra.requestId, id);
});

test("upload guard checks signatures before storage and preserves the complete stream", async () => {
  const { Readable } = require("node:stream");
  const { checkedStorage } = require("../../../shared/validation/media");
  let writes = 0;
  const storage = checkedStorage({
    _removeFile() {},
    _handleFile(req, file, done) {
      writes++;
      const chunks = [];
      file.stream.on("data", chunk => chunks.push(chunk));
      file.stream.on("end", () => done(null, Buffer.concat(chunks)));
    },
  });
  const send = (buffer, originalname = "cover.png") => new Promise((resolve, reject) => {
    const stream = Readable.from([buffer.subarray(0, 3), buffer.subarray(3)], { objectMode: false });
    storage._handleFile({}, { stream, mimetype: "image/png", originalname },
      (error, data) => error ? reject(error) : resolve(data));
  });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  assert.deepEqual(await send(png), png);
  await assert.rejects(send(png, "test.gif"), /Unsupported/);
  await assert.rejects(send(Buffer.alloc(32)), /Unsupported/);
  await assert.rejects(send(Buffer.alloc(0)), /Unsupported/);
  assert.equal(writes, 1);
});

test("branch setup requires inbox verification and resending does not reset credentials", async t => {
  const request = await start(t, { role: "admin" });
  const nodemailer = require("nodemailer");
  const { hashOtp } = require("../../../shared/securityUtils");
  const sent = [];
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async mail => { sent.push(mail); return { messageId: id }; },
  }));
  process.env.EMAIL_USER = "sender@example.invalid";
  process.env.EMAIL_PASS = randomUUID();
  t.after(() => { process.env.EMAIL_USER = ""; process.env.EMAIL_PASS = ""; });
  const original = randomUUID();
  const user = { email, _id: id, name: "Test", tokenVersion: 0, password: original, role: "user", save: async () => {} };
  let filter;
  t.mock.method(User, "findOne", async query => { filter = query; return user; });
  const payload = { name: "Test", branch, email, permissions: ["manage_spaces"], password: randomUUID() };
  const response = await request("auth/create-branch-admin", "POST", payload);
  assert.equal(response.status, 201);
  assert.equal(user.role, "user");
  assert.equal(user.password, original);
  assert.equal((await request("auth/send-credentials-email", "POST", { userId: id, email })).status, 200);
  assert.deepEqual(filter, { email, _id: id });
  assert.equal(user.password, original);
  assert.equal(sent.length, 2);
  for (const message of sent) {
    assert.equal(message.to, email);
    assert.equal(message.html.includes(original), false);
    assert.equal(message.html.includes(payload.password), false);
    assert.match(message.html, /forgot-password/);
  }
  user.resetPasswordOtp = hashOtp("123456");
  user.resetPasswordOtpExpires = new Date(Date.now() + 60000);
  const reset = otp => request("auth/reset-password", "POST", { email, otp, newPassword: randomUUID() }, null);
  assert.equal((await reset("000000")).status, 400);
  assert.equal(user.role, "user");
  assert.equal((await reset("123456")).status, 200);
  assert.equal(user.role, "branch_admin");
  assert.equal(user.branch, branch);
  assert.deepEqual(user.permissions, ["manage_spaces"]);
  assert.equal(user.branchInvite, undefined);
  assert.equal(user.tokenVersion, 1);
  assert.equal((await reset("123456")).status, 400);
  user.role = "super_admin";
  assert.equal((await request("auth/create-branch-admin", "POST", payload)).status, 403);
});

test("multipart requests reject invalid image contents before invoking storage", async t => {
  const request = await start(t, { role: "admin" });
  // Use a separate loopback request to let fetch supply the multipart boundary.
  const base = (await request("health")).url;
  const body = new FormData();
  body.append("file", new Blob([Buffer.alloc(128)], { type: "image/png" }), "sample.png");
  const response = await fetch(new URL("upload", base), {
    method: "POST", body, headers: { authorization: "Bearer " + await device(id, "admin") },
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, "File upload error");
});
