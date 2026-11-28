#!/usr/bin/env node
/**
 * Integration check of the programme tools against the real Supabase project: who can read and change
 * organisations, Champions, the inbox and device prices, and that price history is kept.
 *
 *   npm run test:programme
 *
 * Creates temporary staff accounts (deleted afterwards) and temporary rows (removed at the end).
 */
import { admin, makeChecker, startHarness } from "./lib/staff-harness.mjs";

const { check, ...c } = makeChecker();
const h = await startHarness({ iet: "iet_admin", lotus: "lotus_officer", partner: "partnerships", t2: "t2_desk" });
const created = { orgs: [], champs: [], leads: [] };

try {
  const iet = await h.login(h.emails.iet);
  const lotus = await h.login(h.emails.lotus);
  const partner = await h.login(h.emails.partner);
  const t2 = await h.login(h.emails.t2);

  // Rows the public forms would create (the server writes them with the secret key).
  const org = (await admin.from("organisations").insert({ reference: "ORG-E2E01", name: "E2E Test College", status: "pending" }).select("id").single()).data;
  created.orgs.push(org.id);
  const champ = (await admin.from("champions").insert({ code: "CH-E2E01", full_name: "E2E Champion", active: false }).select("id").single()).data;
  created.champs.push(champ.id);
  const lead = (await admin.from("leads").insert({ kind: "support", name: "E2E Lead", message: "hello" }).select("id").single()).data;
  created.leads.push(lead.id);

  // ---- organisations
  const orgRead = async (cl) => ((await cl.from("organisations").select("id").eq("id", org.id)).data ?? []).length;
  check("iet, lotus and partnerships can read organisations", (await orgRead(iet)) === 1 && (await orgRead(lotus)) === 1 && (await orgRead(partner)) === 1);
  check("t2 cannot read organisations", (await orgRead(t2)) === 0);
  await partner.from("organisations").update({ status: "active" }).eq("id", org.id);
  check("partnerships cannot activate an organisation", (await admin.from("organisations").select("status").eq("id", org.id).single()).data.status === "pending");
  await lotus.from("organisations").update({ status: "active" }).eq("id", org.id);
  check("lotus cannot activate an organisation", (await admin.from("organisations").select("status").eq("id", org.id).single()).data.status === "pending");
  check("iet activates an organisation", ((await iet.from("organisations").update({ status: "active" }).eq("id", org.id).select("status")).data ?? [])[0]?.status === "active");
  check("iet creates its sign-up code", (await iet.from("organisation_codes").insert({ code: "E2ECOLLEGE", organisation_id: org.id })).error === null);
  check("partnerships cannot read sign-up codes", ((await partner.from("organisation_codes").select("code").eq("code", "E2ECOLLEGE")).data ?? []).length === 0);

  // ---- Champions
  const champRead = async (cl) => ((await cl.from("champions").select("id").eq("id", champ.id)).data ?? []).length;
  check("iet and partnerships can read Champions", (await champRead(iet)) === 1 && (await champRead(partner)) === 1);
  check("lotus and t2 cannot read Champions", (await champRead(lotus)) === 0 && (await champRead(t2)) === 0);
  await partner.from("champions").update({ active: true }).eq("id", champ.id);
  check("partnerships cannot activate a Champion", (await admin.from("champions").select("active").eq("id", champ.id).single()).data.active === false);
  check("iet activates a Champion", ((await iet.from("champions").update({ active: true }).eq("id", champ.id).select("active")).data ?? [])[0]?.active === true);

  // ---- inbox
  const leadRead = async (cl) => ((await cl.from("leads").select("id").eq("id", lead.id)).data ?? []).length;
  check("iet and partnerships can read the inbox", (await leadRead(iet)) === 1 && (await leadRead(partner)) === 1);
  check("lotus and t2 cannot read the inbox", (await leadRead(lotus)) === 0 && (await leadRead(t2)) === 0);
  check("partnerships can mark a message handled", ((await partner.from("leads").update({ handled: true }).eq("id", lead.id).select("handled")).data ?? [])[0]?.handled === true);

  // ---- devices and prices
  const device = "e2e-device";
  await admin.from("devices").insert({ id: device, category: "laptop", category_label: "Laptop", name: "E2E Device" });
  await admin.from("device_prices").insert({ device_id: device, price_naira: 100000, monthly24_naira: 5000, stock: "in_stock" });
  const priceRow = { device_id: device, price_naira: 120000, monthly24_naira: 6000, stock: "in_stock" };
  check("partnerships cannot change a price", (await partner.from("device_prices").insert(priceRow)).error !== null);
  check("lotus cannot change a price", (await lotus.from("device_prices").insert(priceRow)).error !== null);
  check("iet changes a price", (await iet.from("device_prices").insert(priceRow)).error === null);
  const history = (await admin.from("device_prices").select("price_naira, effective_to").eq("device_id", device).order("created_at")).data ?? [];
  check("price history keeps the old price and closes it", history.length === 2 && history[0].price_naira === 100000 && history[0].effective_to !== null && history[1].effective_to === null, JSON.stringify(history));
  check("partnerships cannot hide a device", ((await partner.from("devices").update({ active: false }).eq("id", device).select("id")).data ?? []).length === 0);
  check("iet hides a device, and the public no longer sees it", (await iet.from("devices").update({ active: false }).eq("id", device)).error === null && ((await admin.from("devices").select("active").eq("id", device).single()).data.active === false));

  // ---- audit
  // ---- add, edit and delete devices
  const added = "e2e-added-device";
  const row = { id: added, category: "tablet", category_label: "Tablet", name: "E2E Added" };
  check("partnerships cannot add a device", (await partner.from("devices").insert(row)).error !== null);
  check("iet adds a device", (await iet.from("devices").insert(row)).error === null);
  check("iet edits a device", ((await iet.from("devices").update({ name: "E2E Renamed" }).eq("id", added).select("name")).data ?? [])[0]?.name === "E2E Renamed");
  check("partnerships cannot delete a device", ((await partner.from("devices").delete().eq("id", added).select("id")).data ?? []).length === 0);
  const appCust = (await admin.from("customers").insert({ full_name: "E2E Cust", phone: "+2348099990001", state: "Lagos", earning_type: "business" }).select("id").single()).data;
  const appRow = (await admin.from("applications").insert({ customer_id: appCust.id, repayment_route: "direct_debit", period_months: 12, delivery: "delivery", delivery_address: "x" }).select("id").single()).data;
  await admin.from("application_items").insert({ application_id: appRow.id, device_id: added, quantity: 1, price_naira: 1, monthly_naira: 1 });
  const blocked = await iet.from("devices").delete().eq("id", added);
  check("a device used by an application cannot be deleted", blocked.error !== null && /foreign key/i.test(blocked.error.message), blocked.error?.message);
  await admin.from("application_items").delete().eq("application_id", appRow.id);
  await admin.from("applications").delete().eq("id", appRow.id);
  await admin.from("customers").delete().eq("id", appCust.id);
  check("iet deletes an unused device", ((await iet.from("devices").delete().eq("id", added).select("id")).data ?? []).length === 1);

  // ---- admin overview queries (the same selects the page uses)
  const ev = await iet.from("application_events").select("id, from_status, to_status, actor_role, source, created_at, applications(code)").order("id", { ascending: false }).limit(5);
  check("iet can load recent application activity", ev.error === null, ev.error?.message);
  const au = await iet.from("audit_log").select("id, actor_role, action, entity, entity_id, created_at").order("id", { ascending: false }).limit(5);
  check("iet can read the audit log", au.error === null && Array.isArray(au.data), au.error?.message);
  const heads = await Promise.all([
    iet.from("applications").select("id", { count: "exact", head: true }),
    iet.from("leads").select("id", { count: "exact", head: true }).eq("handled", false),
    iet.from("organisations").select("id", { count: "exact", head: true }).eq("status", "pending"),
    iet.from("device_prices").select("id", { count: "exact", head: true }).is("effective_to", null).eq("stock", "out_of_stock"),
  ]);
  check("iet can count applications, messages, organisations and stock", heads.every((r) => r.error === null), heads.map((r) => r.error?.message).join());
  for (const [name, cl] of [["lotus", lotus], ["t2", t2], ["partnerships", partner]]) {
    const r = await cl.from("audit_log").select("id").limit(1);
    check(`${name} cannot read the audit log`, (r.data ?? []).length === 0);
  }
  check("iet can write programme actions to the audit log", (await iet.rpc("log_audit", { p_action: "e2e_programme", p_entity: "device", p_entity_id: device })).error === null);
} finally {
  await admin.from("device_prices").delete().eq("device_id", "e2e-device");
  await admin.from("devices").delete().eq("id", "e2e-device");
  await admin.from("devices").delete().eq("id", "e2e-added-device");
  await admin.from("organisation_codes").delete().eq("code", "E2ECOLLEGE");
  for (const id of created.orgs) await admin.from("organisations").delete().eq("id", id);
  for (const id of created.champs) await admin.from("champions").delete().eq("id", id);
  for (const id of created.leads) await admin.from("leads").delete().eq("id", id);
  await h.cleanup();
}

console.log(c.failures ? `\n${c.failures} check(s) failed` : "\nAll programme security checks passed");
process.exit(c.failures ? 1 : 0);
