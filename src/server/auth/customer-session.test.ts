import { describe, expect, it } from "vitest";
import { decodeCustomerSession, encodeCustomerSession } from "./customer-session";

process.env.SUPABASE_SECRET_KEY = "test-secret-key-0123456789abcdef";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key-0123456789";

describe("customer session cookie", () => {
  const now = 1_000_000_000_000;

  it("round-trips a phone number", () => {
    expect(decodeCustomerSession(encodeCustomerSession("+2348031182290", now), now + 1000)).toBe("+2348031182290");
  });

  it("expires after 7 days", () => {
    const value = encodeCustomerSession("+2348031182290", now);
    expect(decodeCustomerSession(value, now + 7 * 24 * 3600 * 1000 + 1)).toBeNull();
  });

  it("rejects tampering and junk", () => {
    const value = encodeCustomerSession("+2348031182290", now);
    const [payload, sig] = value.split(".");
    const forged = Buffer.from(JSON.stringify({ phone: "+2348099999999", exp: now + 999999999 })).toString("base64url");
    expect(decodeCustomerSession(`${forged}.${sig}`, now)).toBeNull();
    expect(decodeCustomerSession(`${payload}.x${sig}`, now)).toBeNull();
    expect(decodeCustomerSession("garbage", now)).toBeNull();
    expect(decodeCustomerSession(undefined, now)).toBeNull();
  });
});
