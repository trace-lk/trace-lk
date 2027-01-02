const { z } = require("zod");

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_DIGITS_REGEX = /^\+?[0-9]{9,15}$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const emailField = z
  .string({ message: "Please enter a valid email address." })
  .trim()
  .min(1, "Please enter a valid email address.")
  .max(254, "Email address is too long.")
  .refine((val) => EMAIL_REGEX.test(val.toLowerCase()), {
    message: "Please enter a valid email address.",
  });

const phoneField = z
  .string({ message: "Please enter a valid contact phone number." })
  .trim()
  .min(1, "Please enter a valid contact phone number.")
  .max(40, "Please enter a valid contact phone number.")
  .refine((val) => PHONE_DIGITS_REGEX.test(val.replace(/[\s\-()]/g, "")), {
    message: "Please enter a valid contact phone number.",
  });

const optionalNumeric = z
  .union([z.literal(""), z.null(), z.union([
    z.number(), z.string().trim().regex(/^\d{1,12}(?:\.\d{1,4})?$/),
  ]).pipe(z.coerce.number().finite().nonnegative())])
  .optional();

const registrationCreateSchema = z
  .object({
    eventId: z
      .string({ message: "Please select a valid event." })
      .trim()
      .refine((val) => OBJECT_ID_REGEX.test(val), {
        message: "Please select a valid event.",
      }),
    name: z
      .string({ message: "Please fill in all required fields (name, email, contact number)." })
      .trim()
      .min(1, "Please fill in all required fields (name, email, contact number).")
      .max(150, "Name must be 150 characters or fewer."),
    email: emailField,
    contactNumber: phoneField,
    source: z.string().max(100).optional(),
    notes: z
      .string({ message: "Notes must be text." })
      .max(2000, "Notes must be 2,000 characters or fewer.")
      .optional()
      .default(""),
  });

const venueBookingCreateSchema = z
  .object({
    venueId: z.union([z.string().max(100), z.null()]).optional(),
    venueName: z
      .string({ message: "Please fill in all required fields (Venue, Name, Email, Phone, Event Title, Date)." })
      .trim()
      .min(1, "Please select a venue.")
      .max(200, "Venue name is too long."),
    branch: z.string().trim().max(200).optional(),
    name: z
      .string({ message: "Please enter your name." })
      .trim()
      .min(1, "Please enter your name.")
      .max(150, "Name must be 150 characters or fewer."),
    email: emailField,
    phone: phoneField,
    eventTitle: z
      .string({ message: "Please enter an event title." })
      .trim()
      .min(1, "Please enter an event title.")
      .max(200, "Event title must be 200 characters or fewer."),
    eventDate: z
      .string({ message: "Please select an event date." })
      .trim()
      .min(1, "Please select an event date.")
      .max(60, "Invalid event date."),
    durationHours: optionalNumeric,
    guests: optionalNumeric,
    notes: z.string().max(2000, "Notes must be 2,000 characters or fewer.").optional().default(""),
    price: z.union([z.string().max(100), z.number()]).optional(),
  });

const contactCreateSchema = z
  .object({
    name: z
      .string({ message: "Please provide name, email, and message." })
      .trim()
      .min(1, "Please provide name, email, and message.")
      .max(150, "Name must be 150 characters or fewer."),
    email: emailField,
    message: z
      .string({ message: "Please provide name, email, and message." })
      .trim()
      .min(1, "Please provide name, email, and message.")
      .max(5000, "Message must be 5,000 characters or fewer."),
    subject: z.string().trim().max(250).optional(),
    programOfInterest: z.string().trim().max(250).optional(),
  });

module.exports = {
  emailField,
  registrationCreateSchema,
  venueBookingCreateSchema,
  contactCreateSchema,
};
