import { z } from "zod";
import { DELIVERY_METHODS } from "@/domain/application";
import { LAUNCH_STATES, QUESTIONS } from "@/domain/eligibility";
import { REPAYMENT_PERIODS } from "@/domain/pricing";

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1, "Required");

export const eligibilityAnswersSchema = z.object(
  Object.fromEntries(
    QUESTIONS.map((q) => [q.key, z.enum(q.options.map((o) => o.value) as [string, ...string[]])]),
  ) as Record<"earn" | "work" | "pay" | "state", z.ZodEnum<{ [k: string]: string }>>,
);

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
    phoneToken: required(600),
    repayment: z.object({ staffId: text(60).optional(), payday: text(60).optional() }),
    consents: z.object({ share: z.literal(true), terms: z.literal(true) }),
    answers: eligibilityAnswersSchema.optional(),
  })
  .refine((v) => v.delivery !== "collection" || v.locationId, { message: "Choose a collection point", path: ["locationId"] });

export type ApplicationInput = z.infer<typeof applicationSchema>;
