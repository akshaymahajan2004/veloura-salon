import { z } from "zod";

export const createBookingSchema = z.object({
  serviceId: z.string().min(1, "Please select a service."),
  stylistId: z.string().min(1, "Please select a stylist option."), // stylist ID or "any"
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)."),
  startIso: z.string().datetime({ message: "Invalid appointment time slot." }),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s()-]{7,18}$/, "Please enter a valid phone number."),
  preferredContact: z.enum(["EMAIL", "WHATSAPP", "PHONE"]).default("EMAIL"),
  notes: z.string().trim().max(500, "Notes cannot exceed 500 characters.").optional().default(""),
  acceptedPolicy: z.literal(true, {
    errorMap: () => ({ message: "Please review and accept the booking policy to continue." }),
  }),
  paymentChoice: z.enum(["PAY_AT_SALON", "ONLINE"]).optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(400).optional().default(""),
});

export const rescheduleBookingSchema = z.object({
  startIso: z.string().datetime({ message: "Invalid new appointment time slot." }),
  stylistId: z.string().min(1).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s()-]{7,18}$/, "Please enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  subject: z.string().trim().min(2, "Subject is required.").max(140),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(2000),
  website: z.string().max(0).optional(), // Honeypot anti-spam field
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Valid email required."),
  password: z.string().min(6, "Password is required."),
});

export const serviceUpsertSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).optional(),
  categoryId: z.string().min(1),
  description: z.string().trim().min(10).max(2000),
  inclusions: z.array(z.string().trim().min(1).max(140)).default([]),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  priceMinor: z.number().int().min(0),
  discountedPriceMinor: z.number().int().min(0).nullable().optional(),
  durationMinutes: z.number().int().min(10).max(480),
  bufferMinutes: z.number().int().min(0).max(120).default(15),
  isFeatured: z.boolean().default(false),
  bookingEnabled: z.boolean().default(true),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0),
  stylistIds: z.array(z.string()).optional(),
});

export const stylistUpsertSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  role: z.string().trim().min(2).max(120),
  bio: z.string().trim().min(10).max(2000),
  portraitUrl: z.string().trim().max(500).nullable().optional(),
  specializations: z.array(z.string().trim().min(1).max(80)).default([]),
  experienceLabel: z.string().trim().max(120).nullable().optional(),
  instagramUrl: z.string().trim().max(300).nullable().optional(),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0),
  serviceIds: z.array(z.string()).optional(),
});

export const businessSettingsUpdateSchema = z.object({
  salonName: z.string().trim().min(2).max(100),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  tagline: z.string().trim().min(4).max(260),
  address: z.string().trim().min(5).max(300),
  phone: z.string().trim().min(6).max(40),
  whatsappNumber: z.string().trim().min(6).max(30),
  email: z.string().trim().email().max(160),
  instagramUrl: z.string().trim().max(300).nullable().optional(),
  googleMapsUrl: z.string().trim().max(500).nullable().optional(),
  timezone: z.string().trim().min(3).max(80),
  currency: z.string().trim().length(3),
  slotIntervalMinutes: z.number().int().min(10).max(120),
  defaultBufferMinutes: z.number().int().min(0).max(90),
  minNoticeMinutes: z.number().int().min(0).max(10080),
  maxAdvanceDays: z.number().int().min(1).max(365),
  cancellationWindowHours: z.number().int().min(0).max(168),
  rescheduleWindowHours: z.number().int().min(0).max(168),
  pendingExpirationMinutes: z.number().int().min(5).max(120),
  bookingConfirmationMode: z.enum(["AUTO_CONFIRM", "MANUAL_APPROVAL"]),
  onlinePaymentsEnabled: z.boolean(),
  paymentMode: z.enum(["PAY_AT_SALON", "DEPOSIT", "FULL_PAYMENT"]),
  depositPercentage: z.number().int().min(5).max(100),
  reminder24hEnabled: z.boolean(),
  reminder2hEnabled: z.boolean(),
  cancellationPolicy: z.string().trim().min(10).max(1000),
  reschedulingPolicy: z.string().trim().min(10).max(1000),
  lateArrivalPolicy: z.string().trim().min(10).max(1000),
  depositPolicy: z.string().trim().min(10).max(1000),
  noShowPolicy: z.string().trim().min(10).max(1000),
});

