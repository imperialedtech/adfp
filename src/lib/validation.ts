import { z } from "zod";
import { DELIVERY_METHODS } from "@/domain/application";
import { LAUNCH_STATES, QUESTIONS } from "@/domain/eligibility";
import { CHAMPION_REACH, ORG_REPAYMENT_ROUTES, ORG_SIZES, ORG_TYPES } from "@/domain/programme";
import { REPAYMENT_PERIODS } from "@/domain/pricing";

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1, "Required");

export const eligibilityAnswersSchema = z.object(
  Object.fromEntries(
    QUESTIONS.map((q) => [q.key, z.enum(q.options.map((o) => o.value) as [string, ...string[]])]),
  ) as Record<"earn" | "work" | "pay" | "state", z.ZodEnum<{ [k: string]: string }>>,
);

// `website` is a honeypot: real visitors never see or fill it, many bots do.
const honeypot = z.string().max(0).optional();

export const loginSchema = z.object({ code: required(20), phone: required(20) });
const password = z.string().min(8, "At least 8 characters").max(100);
const emailField = z.email().max(160);

export const signupSchema = z
  .object({
    fullName: required(120),
    email: emailField,
    password,
    code: text(20).optional(),
    phone: text(20).optional(),
  })
  .refine((v) => Boolean(v.code) === Boolean(v.phone), { message: "Enter both the code and the phone number, or neither", path: ["code"] });
export const passwordLoginSchema = z.object({ email: emailField, password: z.string().min(1).max(100) });
export const linkApplicationSchema = z.object({ code: required(20), phone: required(20) });
export const resetPasswordSchema = z.object({ email: emailField, code: required(20), phone: required(20), password });

export const phoneInputSchema = z.object({ phone: required(20) });
export const verifyOtpSchema = z.object({ phone: required(20), code: z.string().trim().regex(/^\d{6}$/) });

export const waitlistSchema = z.object({
  name: required(120),
  phone: required(20),
  state: required(60),
});

const uuid = z.uuid();

export const applicationSchema = z
  .object({
    deviceIds: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1).max(5),
    months: z.number().refine((m) => (REPAYMENT_PERIODS as readonly number[]).includes(m)),
    delivery: z.enum(DELIVERY_METHODS),
    deliveryAddress: text(300).optional(),
    locationId: uuid.optional(),
    details: z.object({
      earning: z.enum(["salary", "business"]),
      fullName: required(120),
      email: z.email().max(160),
      state: z.enum(LAUNCH_STATES),
      address: required(300),
      employerId: uuid.optional(),
      employerName: text(160).optional(),
      jobTitle: text(120).optional(),
      businessName: text(160).optional(),
      cac: text(40).optional(),
    }),
    phone: required(20),
    repayment: z.object({ staffId: text(60).optional(), payday: text(60).optional() }),
    consents: z.object({ share: z.literal(true), terms: z.literal(true) }),
    referralCode: text(40).optional(),
    answers: eligibilityAnswersSchema.optional(),
  })
  .refine((v) => v.delivery !== "collection" || v.locationId, { message: "Choose a collection point", path: ["locationId"] });

export type ApplicationInput = z.infer<typeof applicationSchema>;

// ---------------------------------------------------------------- public programme forms
export const organisationSchema = z.object({
  name: required(160),
  type: z.enum(ORG_TYPES),
  contactName: required(120),
  contactPhone: required(20),
  contactEmail: z.email().max(160),
  size: z.enum(ORG_SIZES),
  route: z.enum(ORG_REPAYMENT_ROUTES),
  website: honeypot,
});

export const championSchema = z.object({
  fullName: required(120),
  phone: required(20),
  organisationName: required(160),
  state: required(60),
  reach: z.enum(CHAMPION_REACH),
  website: honeypot,
});

export const helpMessageSchema = z.object({
  name: required(120),
  phone: required(20),
  topic: required(80),
  message: required(1500),
  website: honeypot,
});

export const interestSchema = z.object({
  deviceId: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["device_interest", "quote"]),
  name: required(120),
  phone: required(20),
  message: text(500).optional(),
  website: honeypot,
});
