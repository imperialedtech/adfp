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
import { admin, makeChecker, startHarness } from "./lib/staff-harness.mjs";

const checker = makeChecker();
const check = checker.check;
const h = await startHarness({ iet: "iet_admin", lotus: "lotus_officer", t2: "t2_desk", partner: "partnerships" });
const { emails, cleanup } = h;
const login = (email, { mfa = true } = {}) => h.login(email, mfa);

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

// Password only (no second factor): no powers at all, when the two-factor switch is on.
// The switch is off in normal use, so this check turns it on for a moment and puts it back afterwards.
const before = (await admin.from("app_settings").select("value").eq("key", "staff_mfa_required").maybeSingle()).data?.value ?? "true";
await admin.from("app_settings").upsert({ key: "staff_mfa_required", value: "true" });
const weak = await login(emails.lotus, { mfa: false });
const weakApps = await weak.from("applications").select("id");
check("password-only session sees no applications", (weakApps.data ?? []).length === 0);
check("password-only session cannot approve", (await advance(weak, "approved")).error !== null);
await admin.from("app_settings").upsert({ key: "staff_mfa_required", value: before });
const open = await login(emails.lotus, { mfa: false });
check("a signed-in staff client can read the two-factor switch", (await open.rpc("staff_mfa_required")).data === (before === "true"));
check("with two-factor off, a password-only session gets its role", before === "true" || (await open.from("applications").select("id").eq("id", id)).data?.length === 1);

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
console.log(checker.failures ? `\n${checker.failures} check(s) failed` : "\nAll portal security checks passed");
process.exit(checker.failures ? 1 : 0);
