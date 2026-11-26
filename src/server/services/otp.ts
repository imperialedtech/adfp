import "server-only";
import { randomInt } from "node:crypto";
import { normalisePhone } from "@/domain/phone";
import { adapterMode, mockSms, type SmsAdapter } from "@/server/adapters";
import { hashOtp, issuePhoneToken } from "@/server/auth/otp-token";
import { supabaseOtpRepository, type OtpRepository } from "@/server/repositories/otp";

const CODE_LIFETIME_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_HOUR = 5;
/** Fixed code used while the SMS adapter is "mock". Never reachable once ADAPTER_SMS=live. */
const FALLBACK_DEMO_CODE = "482917";

export type SendResult =
  | { ok: true; demoCode?: string }
  | { ok: false; error: "invalid_phone" | "too_many_requests" | "sms_unavailable" };

export type VerifyResult =
  | { ok: true; phone: string; token: string }
  | { ok: false; error: "invalid_phone" | "no_code" | "expired" | "too_many_attempts" | "wrong_code" };

type Deps = {
  repo: OtpRepository;
  sms: SmsAdapter;
  mode: () => "mock" | "live";
  demoCode: () => string;
  now: () => number;
};

export function createOtpService(deps: Deps) {
  return {
    async send(rawPhone: string): Promise<SendResult> {
      const phone = normalisePhone(rawPhone);
      if (!phone) return { ok: false, error: "invalid_phone" };
      const mock = deps.mode() === "mock";
      // No real SMS provider yet (partner item T4): refuse rather than pretend.
      if (!mock) return { ok: false, error: "sms_unavailable" };

      const sent = await deps.repo.countSince(phone, new Date(deps.now() - 60 * 60 * 1000));
      if (sent >= MAX_SENDS_PER_HOUR) return { ok: false, error: "too_many_requests" };

      const code = deps.demoCode();
      await deps.repo.create({
        phone,
        codeHash: hashOtp(phone, code),
        expiresAt: new Date(deps.now() + CODE_LIFETIME_MS),
      });
      await deps.sms.send({ to: phone, message: `Your ADFP code is ${code}` });
      return { ok: true, demoCode: code };
    },

    async verify(rawPhone: string, code: string): Promise<VerifyResult> {
      const phone = normalisePhone(rawPhone);
      if (!phone) return { ok: false, error: "invalid_phone" };
      const challenge = await deps.repo.latestOpen(phone);
      if (!challenge) return { ok: false, error: "no_code" };
      if (new Date(challenge.expires_at).getTime() <= deps.now()) return { ok: false, error: "expired" };
      if (challenge.attempts >= MAX_ATTEMPTS) return { ok: false, error: "too_many_attempts" };

      if (hashOtp(phone, code.trim()) !== challenge.code_hash) {
        await deps.repo.recordAttempt(challenge.id, challenge.attempts + 1);
        return { ok: false, error: "wrong_code" };
      }
      await deps.repo.consume(challenge.id);
      return { ok: true, phone, token: issuePhoneToken(phone, deps.now()) };
    },
  };
}

const otp = createOtpService({
  repo: supabaseOtpRepository,
  sms: mockSms,
  mode: () => adapterMode("SMS"),
  demoCode: () => process.env.DEMO_OTP || FALLBACK_DEMO_CODE,
  now: () => Date.now(),
});

export const sendOtp = otp.send;
export const verifyOtp = otp.verify;

// Exposed for the live SMS adapter later: a random code instead of the demo code.
export const randomCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
