const test = require("node:test");
const assert = require("node:assert/strict");
const { validateBody } = require("../../../common/middleware/validate");
const {
  registrationCreateSchema,
  venueBookingCreateSchema,
  contactCreateSchema,
} = require("../../../common/validation/schemas");

function runMiddleware(schema, body) {
  let nextCalled = false;
  const req = { body };
  const res = {
    code: 200,
    payload: null,
    status(c) {
      this.code = c;
      return this;
    },
    json(data) {
      this.payload = data;
      return this;
    },
  };
  validateBody(schema)(req, res, () => {
    nextCalled = true;
  });
  return { nextCalled, req, res };
}

test("registrationCreateSchema accepts valid payload and preserves extra fields", () => {
  const { nextCalled, req, res } = runMiddleware(registrationCreateSchema, {
    eventId: "507f1f77bcf86cd799439011",
    name: "  Alex Perera  ",
    email: "alex@example.com",
    contactNumber: "+94 77 123 4567",
    notes: "Excited to attend",
    source: "web",
  });
  assert.equal(nextCalled, true);
  assert.equal(res.code, 200);
  assert.equal(req.body.name, "Alex Perera");
  assert.equal(req.body.source, "web");
});

test("registrationCreateSchema rejects invalid eventId, email, or phone with 400", () => {
  const badId = runMiddleware(registrationCreateSchema, {
    eventId: "not-an-object-id",
    name: "Alex",
    email: "alex@example.com",
    contactNumber: "0771234567",
  });
  assert.equal(badId.nextCalled, false);
  assert.equal(badId.res.code, 400);

  const badEmail = runMiddleware(registrationCreateSchema, {
    eventId: "507f1f77bcf86cd799439011",
    name: "Alex",
    email: "invalid-email",
    contactNumber: "0771234567",
  });
  assert.equal(badEmail.nextCalled, false);
  assert.equal(badEmail.res.code, 400);

  const badPhone = runMiddleware(registrationCreateSchema, {
    eventId: "507f1f77bcf86cd799439011",
    name: "Alex",
    email: "alex@example.com",
    contactNumber: "123",
  });
  assert.equal(badPhone.nextCalled, false);
  assert.equal(badPhone.res.code, 400);
});

test("venueBookingCreateSchema accepts valid booking including empty optional numeric strings", () => {
  const { nextCalled, res } = runMiddleware(venueBookingCreateSchema, {
    venueName: "Bay 07 Auditorium",
    name: "Nimal Silva",
    email: "nimal@company.lk",
    phone: "0712345678",
    eventTitle: "AI Meetup",
    eventDate: "2026-12-25",
    durationHours: "",
    guests: "80",
  });
  assert.equal(nextCalled, true);
  assert.equal(res.code, 200);
});

test("venueBookingCreateSchema rejects missing required fields with 400", () => {
  const { nextCalled, res } = runMiddleware(venueBookingCreateSchema, {
    venueName: "Bay 07 Auditorium",
    name: "Nimal Silva",
    email: "nimal@company.lk",
  });
  assert.equal(nextCalled, false);
  assert.equal(res.code, 400);
});

test("contactCreateSchema accepts valid inquiry and rejects empty or invalid email", () => {
  const ok = runMiddleware(contactCreateSchema, {
    name: "Kasun",
    email: "kasun@trace.lk",
    message: "Interested in co-working space.",
    subject: "Book a co-working space",
    programOfInterest: "Book a co-working space",
  });
  assert.equal(ok.nextCalled, true);

  const bad = runMiddleware(contactCreateSchema, {
    name: "Kasun",
    email: "bad-email",
    message: "Hello",
  });
  assert.equal(bad.nextCalled, false);
  assert.equal(bad.res.code, 400);
});
