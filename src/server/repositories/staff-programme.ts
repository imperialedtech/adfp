import "server-only";
import type { OrganisationStatus } from "@/domain/programme";
import type { StockStatus } from "@/domain/device";
import { createUserClient } from "./supabase-clients";

export type OrganisationRow = {
  id: string;
  reference: string;
  name: string;
  type: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  size: string | null;
  route: string | null;
  status: OrganisationStatus;
  createdAt: string;
  code: string | null;
};

export type ChampionRow = {
  id: string;
  code: string;
  fullName: string;
  phone: string | null;
  organisationName: string | null;
  state: string | null;
  reach: string | null;
  active: boolean;
  createdAt: string;
  referrals: number;
};

export type LeadRow = {
  id: string;
  kind: "support" | "quote" | "device_interest" | "waitlist";
  name: string | null;
  phone: string | null;
  message: string | null;
  deviceName: string | null;
  handled: boolean;
  createdAt: string;
};

export type AdminDeviceRow = {
  id: string;
  name: string;
  categoryLabel: string;
  flag: string | null;
  active: boolean;
  retail: boolean;
  price: {
    priceNaira: number;
    wasPriceNaira: number | null;
    monthly24Naira: number;
    fixedMonthly: boolean;
    stock: StockStatus;
    availabilityNote: string | null;
  } | null;
};

export type PriceChange = {
  priceNaira: number;
  wasPriceNaira: number | null;
  monthly24Naira: number;
  fixedMonthly: boolean;
  stock: StockStatus;
  availabilityNote: string | null;
};

/** Programme administration. Runs as the signed-in staff member, so RLS decides who may read and write. */
export interface StaffProgrammeRepository {
  listOrganisations(): Promise<OrganisationRow[]>;
  setOrganisationStatus(id: string, status: OrganisationStatus): Promise<void>;
  ensureOrganisationCode(organisationId: string, code: string): Promise<string>;
  listChampions(): Promise<ChampionRow[]>;
  setChampionActive(id: string, active: boolean): Promise<void>;
  listLeads(): Promise<LeadRow[]>;
  setLeadHandled(id: string, handled: boolean): Promise<void>;
  listAdminDevices(): Promise<AdminDeviceRow[]>;
  changePrice(deviceId: string, change: PriceChange): Promise<void>;
  setDeviceActive(deviceId: string, active: boolean): Promise<void>;
}

function fail(what: string, message: string): never {
  throw new Error(`${what}: ${message}`);
}

export const supabaseStaffProgrammeRepository: StaffProgrammeRepository = {
  async listOrganisations() {
    const supabase = await createUserClient();
    const { data, error } = await supabase
      .from("organisations")
      .select("id, reference, name, org_type, contact_name, contact_phone, contact_email, size_band, repayment_route, status, created_at, organisation_codes(code, active)")
      .order("created_at", { ascending: false });
    if (error) fail("Could not load organisations", error.message);
    return data.map((o) => ({
      id: o.id,
      reference: o.reference,
      name: o.name,
      type: o.org_type,
      contactName: o.contact_name,
      contactPhone: o.contact_phone,
      contactEmail: o.contact_email,
      size: o.size_band,
      route: o.repayment_route,
      status: o.status as OrganisationStatus,
      createdAt: o.created_at,
      code: (o.organisation_codes as { code: string; active: boolean }[]).find((c) => c.active)?.code ?? null,
    }));
  },

  async setOrganisationStatus(id, status) {
    const supabase = await createUserClient();
    const { error } = await supabase.from("organisations").update({ status }).eq("id", id);
    if (error) fail("Could not update organisation", error.message);
    if (status !== "active") {
      // A suspended or pending organisation's code stops working.
      await supabase.from("organisation_codes").update({ active: false }).eq("organisation_id", id);
    } else {
      await supabase.from("organisation_codes").update({ active: true }).eq("organisation_id", id);
    }
  },

  /** Gives the organisation a sign-up code if it has none; returns the code in use. Appends digits on a clash. */
  async ensureOrganisationCode(organisationId, wanted) {
    const supabase = await createUserClient();
    const existing = await supabase.from("organisation_codes").select("code").eq("organisation_id", organisationId).limit(1).maybeSingle();
    if (existing.error) fail("Could not read code", existing.error.message);
    if (existing.data) return existing.data.code;
    for (let n = 0; n < 20; n++) {
      const code = n === 0 ? wanted : `${wanted.slice(0, 10)}${n + 1}`;
      const { error } = await supabase.from("organisation_codes").insert({ code, organisation_id: organisationId, active: true });
      if (!error) return code;
      if (error.code !== "23505") fail("Could not create code", error.message);
    }
    fail("Could not create code", "too many clashes");
  },

  async listChampions() {
    const supabase = await createUserClient();
    const { data, error } = await supabase
      .from("champions")
      .select("id, code, full_name, phone, organisation_name, state, reach, active, created_at, referrals(id)")
      .order("created_at", { ascending: false });
    if (error) fail("Could not load Champions", error.message);
    return data.map((c) => ({
      id: c.id,
      code: c.code,
      fullName: c.full_name,
      phone: c.phone,
      organisationName: c.organisation_name,
      state: c.state,
      reach: c.reach,
      active: c.active,
      createdAt: c.created_at,
      referrals: (c.referrals as unknown[]).length,
    }));
  },

  async setChampionActive(id, active) {
    const { error } = await (await createUserClient()).from("champions").update({ active }).eq("id", id);
    if (error) fail("Could not update Champion", error.message);
  },

  async listLeads() {
    const { data, error } = await (await createUserClient())
      .from("leads")
      .select("id, kind, name, phone, message, handled, created_at, devices(name)")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) fail("Could not load inbox", error.message);
    return data.map((l) => ({
      id: l.id,
      kind: l.kind as LeadRow["kind"],
      name: l.name,
      phone: l.phone,
      message: l.message,
      deviceName: (l.devices as unknown as { name: string } | null)?.name ?? null,
      handled: l.handled,
      createdAt: l.created_at,
    }));
  },

  async setLeadHandled(id, handled) {
    const { error } = await (await createUserClient()).from("leads").update({ handled }).eq("id", id);
    if (error) fail("Could not update message", error.message);
  },

  async listAdminDevices() {
    const { data, error } = await (await createUserClient())
      .from("devices")
      .select("id, name, category_label, flag, active, retail, sort_order, device_prices(price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note, effective_to)")
      .order("sort_order");
    if (error) fail("Could not load devices", error.message);
    return data.map((d) => {
      const current = (d.device_prices as { effective_to: string | null; price_naira: number; was_price_naira: number | null; monthly24_naira: number; fixed_monthly: boolean; stock: StockStatus; availability_note: string | null }[]).find(
        (p) => p.effective_to === null,
      );
      return {
        id: d.id,
        name: d.name,
        categoryLabel: d.category_label,
        flag: d.flag,
        active: d.active,
        retail: d.retail,
        price: current
          ? {
              priceNaira: current.price_naira,
              wasPriceNaira: current.was_price_naira,
              monthly24Naira: current.monthly24_naira,
              fixedMonthly: current.fixed_monthly,
              stock: current.stock,
              availabilityNote: current.availability_note,
            }
          : null,
      };
    });
  },

  /** Adds a new current price row; the database closes the previous one, keeping history. */
  async changePrice(deviceId, c) {
    const { error } = await (await createUserClient()).from("device_prices").insert({
      device_id: deviceId,
      price_naira: c.priceNaira,
      was_price_naira: c.wasPriceNaira,
      monthly24_naira: c.monthly24Naira,
      fixed_monthly: c.fixedMonthly,
      stock: c.stock,
      availability_note: c.availabilityNote,
    });
    if (error) fail("Could not change price", error.message);
  },

  async setDeviceActive(deviceId, active) {
    const { error } = await (await createUserClient()).from("devices").update({ active }).eq("id", deviceId);
    if (error) fail("Could not update device", error.message);
  },
};
