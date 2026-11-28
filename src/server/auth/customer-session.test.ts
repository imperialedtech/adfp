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

import { decodeSession, encodeAccountSession } from "./customer-session";

describe("account sessions", () => {
  const now = 1_000_000_000_000;
  it("round-trips an account id and tells it apart from a phone session", () => {
    const acct = encodeAccountSession("11111111-1111-1111-1111-111111111111", now);
    expect(decodeSession(acct, now + 1000)).toEqual({ account: "11111111-1111-1111-1111-111111111111" });
    expect(decodeCustomerSession(acct, now + 1000)).toBeNull();
    expect(decodeSession(encodeCustomerSession("+2348031182290", now), now + 1000)).toEqual({ phone: "+2348031182290" });
  });
  it("rejects a tampered account id", () => {
    const [, sig] = encodeAccountSession("a", now).split(".");
    const forged = Buffer.from(JSON.stringify({ account: "b", exp: now + 99999999 })).toString("base64url");
    expect(decodeSession(`${forged}.${sig}`, now)).toBeNull();
  });
});
