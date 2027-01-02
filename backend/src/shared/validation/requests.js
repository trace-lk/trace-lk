const { z } = require("zod");
const { matchesHeader } = require("./media");
const { emailField } = require("./schemas");

const line = max => z.string().trim().min(1).max(max).regex(/^[^\r\n\0]+$/, "Expected a single line.");
const text = max => z.string().max(max);
const password = z.string().min(1).max(1024);
const id = z.string().regex(/^[\da-f]{24}$/i, "Invalid identifier.");
const code = z.string().trim().regex(/^\d{6}$/, "Expected a six-digit code.");
const permissions = z.array(z.enum([
  "manage_events", "manage_registrations", "manage_spaces", "view_analytics",
])).max(4);
const optionalLink = text(2048).trim().refine(value => {
  if (!value) return true;
  if (/[\s\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}, "Enter a valid HTTP or HTTPS URL.");

const image = text(10 * 1024 * 1024).trim().refine(value => {
  if (!value || /^\/(?!\/)[^\\\r\n]*$/.test(value)) return true;
  if (!value.startsWith("data:")) return optionalLink.safeParse(value).success;
  const match = /^data:image\/(png|jpe?g|webp|gif|avif);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const bytes = Buffer.from(match[2].slice(0, 24), "base64");
  return bytes.length >= 16 && matchesHeader(bytes, "image/" + match[1]);
}, "Invalid image or URL.");

const profile = {
  name: line(150).optional(),
  avatar: image.nullable().optional(),
  contactNumber: text(40).optional(),
};
const optionalEmail = emailField.optional();
const status = (...values) => z.enum(values);
const changes = fields => z.object(fields).refine(value => Object.keys(value).length > 0, {
  message: "No supported changes supplied.",
});
const editStatus = (...values) => changes({
  status: status(...values).optional(), notes: text(5000).optional(),
});

const eventFields = {
  title: line(300), description: text(100000).min(1), category: text(200).optional(),
  date: line(64).refine(value => Number.isFinite(Date.parse(value)), "Invalid date."),
  time: line(150), location: line(1000),
  capacity: z.union([z.number(), z.string().regex(/^\d{1,8}$/)]).pipe(z.coerce.number().int().positive()).optional(),
  status: status("upcoming", "past", "draft").optional(),
  coverImage: image.optional(), videoUrl: text(2048).optional(),
  videoUrls: z.array(text(2048)).max(100).optional(),
  gallery: z.array(z.union([image, z.object({
    _id: text(150).optional(), id: text(150).optional(), url: image, caption: text(2000).optional(),
  })])).max(500).optional(),
  highlights: z.array(text(2000)).max(100).optional(),
  speaker: z.object({
    name: text(250).optional(), role: text(250).optional(), bio: text(10000).optional(),
    avatar: image.optional(),
  }).nullish(),
  socialLinks: z.object({
    facebook: optionalLink.optional(), instagram: optionalLink.optional(),
    twitter: optionalLink.optional(), linkedin: optionalLink.optional(),
  }).optional(),
};
const venueFields = {
  name: line(300), branch: line(200).optional(), address: line(1000),
  city: text(250).optional(), province: text(250).optional(),
  capacity: z.union([line(100), z.number().positive()]),
  pricePerHour: z.union([z.number().nonnegative(), z.string().regex(/^(?:\d{1,12}(?:\.\d{1,4})?)?$/)]).optional(),
  rentalPrice: text(150).optional(), isOnDemand: z.boolean().optional(),
  includeTax: z.boolean().optional(), taxLabelType: text(100).optional(),
  type: text(150).optional(), description: text(50000).optional(),
  status: status("Available", "Reserved", "Under Maintenance").optional(),
  coverImage: image.optional(), images: z.array(image).max(200).optional(),
  amenities: z.union([text(10000), z.array(text(500)).max(250)]).optional(),
};
const list = z.union([text(50000), z.array(text(5000)).max(500)]);
const programFields = {
  programId: text(120), title: line(300), slug: text(250), badge: text(150), icon: text(250),
  description: text(100000), shortDescription: text(5000), coverImage: image,
  duration: text(200), fee: text(150), objectives: list, targetAudience: list,
  benefits: list, activities: list, learningOutcomes: list, highlights: list,
  coordinator: z.object({ name: text(250), email: text(254), title: text(250), phone: text(60) }).partial(),
  coordinatorName: text(250), coordinatorEmail: text(254), coordinatorTitle: text(250), coordinatorPhone: text(60),
  featured: z.boolean(), enrollmentOpen: z.boolean(), cohort: text(250),
  totalSeats: z.union([z.number().int().nonnegative(), z.string().regex(/^\d{1,8}$/)]),
  status: status("Active", "Upcoming", "Archived"),
};
const patch = fields => z.object(fields).partial().refine(value => Object.keys(value).length > 0,
  { message: "No supported changes supplied." });

module.exports = {
  eventCreate: z.object({ ...eventFields, branch: line(200).optional() }),
  eventUpdate: patch(eventFields),
  venueCreate: z.object(venueFields),
  venueUpdate: patch(venueFields),
  programCreate: z.object(programFields).partial().required({ title: true, description: true }),
  programUpdate: patch(programFields),
  login: z.object({ email: emailField, password, mfaCode: code.optional() }),
  signup: z.object({
    name: line(150), email: emailField, password, confirmPassword: password.optional(),
    contactNumber: text(40).optional(),
  }),
  register: z.object({
    name: line(150), email: emailField, password, phone: text(40).optional(),
    organization: text(250).optional(),
  }),
  forgot: z.object({ email: emailField }),
  verifyOtp: z.object({ email: emailField, otp: code }),
  verifyCode: z.object({ email: emailField, code }),
  resetEvents: z.object({ email: emailField, otp: code, newPassword: password.min(8) }),
  resetAcademy: z.object({ email: emailField, code, newPassword: password.min(8) }),
  password: z.object({ currentPassword: password, newPassword: password.min(8) }),
  eventProfile: changes({ ...profile, email: optionalEmail }),
  academyProfile: changes({
    name: profile.name, avatar: profile.avatar, phone: text(40).optional(),
    organization: text(250).optional(), bio: text(5000).optional(),
  }),
  branchAdmin: z.object({
    name: line(150), email: emailField,
    branch: line(200), permissions: permissions.optional(),
  }),
  adminEdit: changes({ ...profile, branch: line(200).optional(), permissions: permissions.optional() }),
  credentials: z.object({
    userId: id.optional(), email: optionalEmail,
  }).refine(data => data.userId || data.email, { message: "Account identifier required." }),
  bookingStatus: editStatus("Pending", "Confirmed", "Contacted", "Cancelled"),
  registrationStatus: editStatus("Confirmed", "Pending", "Cancelled"),
  academyStatus: z.object({ status: status("Pending", "Approved", "Rejected", "Active") }),
  academyRole: z.object({ role: status("admin", "participant") }),
  contactReply: z.object({
    replyMessage: text(5000).trim().min(1), subject: text(250).optional(), programOfInterest: text(250).optional(),
  }),
  contactStatus: changes({
    status: status("Unread", "Read", "Replied", "Archived").optional(), replyNotes: text(5000).optional(),
  }),
  academyRegistration: z.object({
    programId: line(120).or(z.literal("")).nullish(), programSlug: line(250).or(z.literal("")).nullish(),
    fullName: line(150).or(z.literal("")).optional(), email: emailField.or(z.literal("")).optional(), phoneNumber: text(40).optional(),
    organization: text(250).optional(), additionalInformation: text(5000).optional(),
  }).refine(data => data.programId || data.programSlug, { message: "Program required." }),
  visit: z.object({
    organizationName: line(250), organizationType: line(150), contactPerson: line(150),
    email: emailField, phone: line(40),
    numberOfParticipants: z.union([z.number(), z.string().regex(/^\d{1,6}$/)]).pipe(z.coerce.number().int().positive().max(999999)),
    participantAgeGroup: text(150).optional(), preferredVisitDate: line(64),
    preferredTime: line(100), visitPurpose: text(5000).trim().min(1),
    areasOfInterest: z.array(line(250)).max(100).optional(), additionalRequirements: text(5000).optional(),
  }),
  visitStatus: changes({
    status: status("Pending", "Approved", "Rejected", "Confirmed", "Completed", "Cancelled").optional(),
    adminNotes: text(5000).optional(), allocatedHost: text(200).optional(),
    preferredVisitDate: text(64).optional(), preferredTime: text(100).optional(),
  }),
  chat: z.object({
    message: text(2000).trim().min(1),
    conversationHistory: z.array(z.object({
      text: text(32000).optional(), content: text(32000).optional(),
      sender: text(32).optional(), role: text(32).optional(),
    })).max(50).optional(),
  }),
};
