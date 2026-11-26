#!/usr/bin/env node
/**
 * Integration check of staff security against the real Supabase project: two-factor, role ownership
 * of each status step, masking and the audit log. Creates four temporary staff accounts
 * (…e2e@adfp-demo.test) with a random password and deletes them afterwards.
 *
 *   node --env-file=.env.local scripts/e2e-portal.mjs
 *
 * It submits one sample application each run (history rows are append-only, so it stays).
 */
import { createHmac, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const password = randomBytes(12).toString("base64url");

// RFC 6238 TOTP (SHA-1, 6 digits, 30 s) so the script can act as the authenticator app.
function base32(s) {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of s.replace(/=+$/, "").toUpperCase()) bits += a.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
}
function totp(secret, t = Date.now()) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = createHmac("sha1", base32(secret)).update(counter).digest();
  const o = h[19] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000)).padStart(6, "0");
}

let failures = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${ok ? "" : "  " + extra}`);
  if (!ok) failures++;
};

async function login(email, { mfa = true } = {}) {
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login ${email}: ${error.message}`);
  if (!mfa) return client;
  const { data: factors } = await client.auth.mfa.listFactors();
  let secret;
  let factorId = factors.totp.find((f) => f.status === "verified")?.id;
  if (!factorId) {
    for (const f of factors.all.filter((x) => x.status === "unverified")) await client.auth.mfa.unenroll({ factorId: f.id });
    const { data, error: e } = await client.auth.mfa.enroll({ factorType: "totp" });
    if (e) throw new Error(`enrol: ${e.message}`);
    factorId = data.id;
    secret = data.totp.secret;
    secrets.set(email, secret);
  }
  secret ??= secrets.get(email);
  const { error: v } = await client.auth.mfa.challengeAndVerify({ factorId, code: totp(secret) });
  if (v) throw new Error(`mfa verify ${email}: ${v.message}`);
  return client;
}
const secrets = new Map();

const emails = {
  iet: "iet.e2e@adfp-demo.test",
  lotus: "lotus.e2e@adfp-demo.test",
  t2: "t2.e2e@adfp-demo.test",
  partner: "partner.e2e@adfp-demo.test",
};
// Temporary accounts for this run only: created here, deleted at the end (even on failure).
const roles = { iet: "iet_admin", lotus: "lotus_officer", t2: "t2_desk", partner: "partnerships" };
const created = [];
async function cleanup() {
  for (const id of created) await admin.auth.admin.deleteUser(id);
}
for (const [key, email] of Object.entries(emails)) {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    await cleanup();
    throw new Error(`create ${email}: ${error.message}`);
  }
  created.push(data.user.id);
  await admin.from("profiles").insert({ id: data.user.id, kind: "staff", staff_role: roles[key], display_name: `E2E ${key}` });
}
const list = { users: created.map((id, i) => ({ id, email: Object.values(emails)[i] })) };

// A fresh application to walk through the workflow.
const { data: device } = await admin.from("devices").select("id").eq("id", "aelia").single();
const { data: loc } = await admin.from("locations").select("id").limit(1).single();
const code = (
  await admin.rpc("submit_application", {
    p: {
      customer: { full_name: "Portal Tester", phone: "+2348012345678", email: "t@x.test", state: "Lagos", address: "1 Road", earning_type: "business", employer_or_business: "Shop" },
      eligibility: null,
      consents: [{ purpose: "test", text_version: "e2e" }],
      application: { repayment_route: "direct_debit", period_months: 24, delivery: "collection", location_id: loc.id },
      items: [{ device_id: device.id, quantity: 1, price_naira: 340000, monthly_naira: 16981 }],
    },
  })
).data;
check("application created", /^ADFP-/.test(code));
const { data: appRow } = await admin.from("applications").select("id").eq("code", code).single();
const id = appRow.id;
const advance = (client, to) => client.rpc("advance_application", { p_application_id: id, p_to: to });

// Password only (no second factor): no powers at all.
const weak = await login(emails.lotus, { mfa: false });
const weakApps = await weak.from("applications").select("id");
check("password-only session sees no applications", (weakApps.data ?? []).length === 0);
check("password-only session cannot approve", (await advance(weak, "approved")).error !== null);
await admin.auth.admin.signOut((list.users.find((u) => u.email === emails.lotus)).id).catch(() => {});

const lotus = await login(emails.lotus);
const iet = await login(emails.iet);
const t2 = await login(emails.t2);
const partner = await login(emails.partner);

check("lotus sees the application", ((await lotus.from("applications").select("id").eq("id", id)).data ?? []).length === 1);
check("lotus cannot set up a device (not approved yet / not its step)", (await advance(lotus, "device_setup")).error !== null);
check("iet cannot approve financing", (await advance(iet, "approved")).error !== null);
check("t2 cannot approve financing", (await advance(t2, "approved")).error !== null);
check("lotus approves", (await advance(lotus, "approved")).error === null);
check("lotus cannot approve twice", (await advance(lotus, "approved")).error !== null);
check("lotus cannot skip ahead", (await advance(lotus, "sim_active")).error !== null);
check("t2 cannot set up the device", (await advance(t2, "device_setup")).error !== null);
check("iet sets up the device", (await advance(iet, "device_setup")).error === null);
check("iet cannot activate the SIM", (await advance(iet, "sim_active")).error !== null);

check("t2 cannot read base applications", ((await t2.from("applications").select("id")).data ?? []).length === 0);
check("t2 cannot read customers", ((await t2.from("customers").select("id")).data ?? []).length === 0);
const masked = (await t2.from("applications_masked").select("customer_name, customer_phone, device_names, status").eq("id", id)).data ?? [];
check("t2 sees the masked row", masked.length === 1 && masked[0].customer_name === "P***** T*****" && masked[0].customer_phone === "0801****678", JSON.stringify(masked));
check("t2 activates the SIM", (await advance(t2, "sim_active")).error === null);

check("partnerships sees only masked data", ((await partner.from("applications").select("id")).data ?? []).length === 0 && ((await partner.from("applications_masked").select("id").eq("id", id)).data ?? []).length === 1);
check("partnerships cannot change status", (await advance(partner, "out_for_delivery")).error !== null);

check("iet marks out for delivery", (await advance(iet, "out_for_delivery")).error === null);
check("iet marks delivered", (await advance(iet, "delivered")).error === null);
check("delivered is final", (await advance(iet, "declined")).error !== null);

const events = (await iet.from("application_events").select("to_status, actor_role").eq("application_id", id).order("id")).data ?? [];
check(
  "history records every step with the acting role",
  events.map((e) => `${e.to_status}:${e.actor_role}`).join(",") ===
    "with_lotus:null,approved:lotus_officer,device_setup:iet_admin,sim_active:t2_desk,out_for_delivery:iet_admin,delivered:iet_admin",
  events.map((e) => `${e.to_status}:${e.actor_role}`).join(","),
);
check("history cannot be edited", (await iet.from("application_events").update({ note: "x" }).eq("application_id", id)).error !== null ||
  ((await iet.from("application_events").select("note").eq("application_id", id)).data ?? []).every((e) => e.note === null));

check("audit log is writable only through log_audit", (await iet.from("audit_log").insert({ action: "forged", entity: "x" })).error !== null);
check("log_audit works for staff", (await iet.rpc("log_audit", { p_action: "e2e", p_entity: "application", p_entity_id: id })).error === null);
check("lotus cannot read the audit log", ((await lotus.from("audit_log").select("id")).data ?? []).length === 0);
check("iet can read the audit log", ((await iet.from("audit_log").select("id").eq("action", "e2e")).data ?? []).length >= 1);
check("lotus cannot list staff profiles", ((await lotus.from("profiles").select("id")).data ?? []).length === 1);

await cleanup();
console.log(failures ? `\n${failures} check(s) failed` : "\nAll portal security checks passed");
process.exit(failures ? 1 : 0);
