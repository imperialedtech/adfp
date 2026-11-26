"use server";

import { phoneInputSchema, verifyOtpSchema } from "@/lib/validation";
import { submitApplication, type SubmitResult } from "@/server/services/applications";
import { sendOtp, verifyOtp, type SendResult, type VerifyResult } from "@/server/services/otp";

export async function sendOtpAction(input: { phone: string }): Promise<SendResult> {
  const parsed = phoneInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_phone" };
  return sendOtp(parsed.data.phone);
}

export async function verifyOtpAction(input: { phone: string; code: string }): Promise<VerifyResult> {
  const parsed = verifyOtpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "wrong_code" };
  return verifyOtp(parsed.data.phone, parsed.data.code);
}

export async function submitApplicationAction(input: unknown): Promise<SubmitResult> {
  return submitApplication(input);
}
