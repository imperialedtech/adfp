/**
 * Shared set-up for the integration scripts (scripts/e2e-*.mjs): temporary staff accounts with a random
 * password and real two-factor enrolment against the Supabase project, deleted again by cleanup().
 * Requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY.
 */
import { createHmac, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

// RFC 6238 TOTP (SHA-1, 6 digits, 30 s) so a script can act as the authenticator app.
function base32(s) {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of s.replace(/=+$/, "").toUpperCase()) bits += a.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
}
export function totp(secret, t = Date.now()) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = createHmac("sha1", base32(secret)).update(counter).digest();
  const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export function makeChecker() {
  let failures = 0;
  return {
    check(name, ok, extra = "") {
      console.log(`${ok ? "pass" : "FAIL"}  ${name}${ok ? "" : "  " + extra}`);
      if (!ok) failures++;
    },
    get failures() {
      return failures;
    },
  };
}

/**
 * Creates one temporary staff account per entry of `roles` ({ key: staff_role }) and returns signed-in
 * clients at full two-factor level, plus cleanup() which deletes the accounts.
 */
export async function startHarness(roles, { mfa = true } = {}) {
  const password = randomBytes(12).toString("base64url");
  const created = [];
  const emails = {};
  const secrets = new Map();

  async function cleanup() {
    for (const id of created) await admin.auth.admin.deleteUser(id);
    created.length = 0;
  }

  async function login(email, withMfa = mfa) {
    const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(`login ${email}: ${error.message}`);
    if (!withMfa) return client;
    const { data: factors } = await client.auth.mfa.listFactors();
    let factorId = factors.totp.find((f) => f.status === "verified")?.id;
    if (!factorId) {
      const { data, error: e } = await client.auth.mfa.enroll({ factorType: "totp" });
      if (e) throw new Error(`enrol: ${e.message}`);
      factorId = data.id;
      secrets.set(email, data.totp.secret);
    }
    const { error: v } = await client.auth.mfa.challengeAndVerify({ factorId, code: totp(secrets.get(email)) });
    if (v) throw new Error(`mfa verify ${email}: ${v.message}`);
    return client;
  }

  try {
    for (const [key, role] of Object.entries(roles)) {
      const email = `${key}.e2e@adfp-demo.test`;
      emails[key] = email;
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) throw new Error(`create ${email}: ${error.message}`);
      created.push(data.user.id);
      const { error: pe } = await admin.from("profiles").insert({ id: data.user.id, kind: "staff", staff_role: role, display_name: `E2E ${key}` });
      if (pe) throw new Error(`profile ${email}: ${pe.message}`);
    }
  } catch (e) {
    await cleanup();
    throw e;
  }

  return { emails, login, cleanup, ids: created };
}
