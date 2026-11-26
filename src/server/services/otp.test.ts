import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyPhoneToken } from "@/server/auth/otp-token";
import type { OtpChallenge, OtpRepository } from "@/server/repositories/otp";
import { createOtpService } from "./otp";

process.env.SUPABASE_SECRET_KEY = "test-secret-key-0123456789abcdef";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key-0123456789";

function memoryRepo() {
  const rows: (OtpChallenge & { phone: string; created: number; consumed: boolean })[] = [];
  const repo: OtpRepository = {
    async create({ phone, codeHash, expiresAt }) {
      rows.push({ id: String(rows.length + 1), phone, code_hash: codeHash, expires_at: expiresAt.toISOString(), attempts: 0, created: now, consumed: false });
    },
    async countSince(phone, since) {
      return rows.filter((r) => r.phone === phone && r.created >= since.getTime()).length;
    },
    async latestOpen(phone) {
      return [...rows].reverse().find((r) => r.phone === phone && !r.consumed) ?? null;
    },
    async recordAttempt(id, attempts) {
      rows.find((r) => r.id === id)!.attempts = attempts;
    },
    async consume(id) {
      rows.find((r) => r.id === id)!.consumed = true;
    },
  };
  return repo;
}

let now = 1_000_000_000_000;
let mode: "mock" | "live" = "mock";
const sms = { send: vi.fn(async () => {}) };
let service: ReturnType<typeof createOtpService>;

beforeEach(() => {
  now = 1_000_000_000_000;
  mode = "mock";
  sms.send.mockClear();
  service = createOtpService({ repo: memoryRepo(), sms, mode: () => mode, demoCode: () => "123456", now: () => now });
});

describe("one-time codes", () => {
  it("sends a code and verifies it, returning a token bound to the phone", async () => {
    const sent = await service.send("0803 118 2290");
    expect(sent).toEqual({ ok: true, demoCode: "123456" });
    expect(sms.send).toHaveBeenCalledOnce();

    const verified = await service.verify("08031182290", "123456");
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.phone).toBe("+2348031182290");
      expect(verifyPhoneToken(verified.token, "+2348031182290", now)).toBe(true);
      expect(verifyPhoneToken(verified.token, "+2348099999999", now)).toBe(false);
      expect(verifyPhoneToken(verified.token, "+2348031182290", now + 31 * 60 * 1000)).toBe(false);
      expect(verifyPhoneToken(verified.token.slice(0, -2) + "xx", "+2348031182290", now)).toBe(false);
    }
  });

  it("uses a code only once", async () => {
    await service.send("08031182290");
    await service.verify("08031182290", "123456");
    expect(await service.verify("08031182290", "123456")).toEqual({ ok: false, error: "no_code" });
  });

  it("rejects wrong codes and locks after five attempts", async () => {
    await service.send("08031182290");
    for (let i = 0; i < 5; i++) expect(await service.verify("08031182290", "000000")).toEqual({ ok: false, error: "wrong_code" });
    expect(await service.verify("08031182290", "123456")).toEqual({ ok: false, error: "too_many_attempts" });
  });

  it("expires codes after ten minutes", async () => {
    await service.send("08031182290");
    now += 11 * 60 * 1000;
    expect(await service.verify("08031182290", "123456")).toEqual({ ok: false, error: "expired" });
  });

  it("limits how many codes one number can request per hour", async () => {
    for (let i = 0; i < 5; i++) expect((await service.send("08031182290")).ok).toBe(true);
    expect(await service.send("08031182290")).toEqual({ ok: false, error: "too_many_requests" });
  });

  it("rejects bad numbers and refuses to fake SMS in live mode", async () => {
    expect(await service.send("123")).toEqual({ ok: false, error: "invalid_phone" });
    mode = "live";
    expect(await service.send("08031182290")).toEqual({ ok: false, error: "sms_unavailable" });
  });
});
