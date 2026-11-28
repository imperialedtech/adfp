import "server-only";
import type { ApplicationStatus } from "@/domain/status";
import { createAdminClient } from "./supabase-clients";

/** Shape the database function expects. Built by the application service from validated input. */
export type SubmitPayload = {
  customer: {
    full_name: string;
    phone: string;
    email: string | null;
    state: string;
    address: string;
    earning_type: string;
    employer_or_business: string | null;
  };
  eligibility: { answers: Record<string, string>; result: "eligible" | "waitlist" } | null;
  consents: { purpose: string; text_version: string }[];
  application: {
    organisation_id: string | null;
    champion_id: string | null;
    repayment_route: string;
    period_months: number;
    delivery: "delivery" | "collection";
    delivery_address: string | null;
    location_id: string | null;
    repayment_details: Record<string, string>;
  };
  items: { device_id: string; quantity: number; price_naira: number; monthly_naira: number }[];
};

export type ApplicationSummary = {
  code: string;
  status: string;
  periodMonths: number;
  delivery: "delivery" | "collection";
  repaymentRoute: string;
  firstName: string;
  createdAt: string;
  items: { name: string; priceNaira: number; monthlyNaira: number }[];
};

export type TrackedApplication = {
  code: string;
  status: ApplicationStatus;
  delivery: "delivery" | "collection";
  periodMonths: number;
  repaymentRoute: string;
  firstName: string;
  createdAt: string;
  items: { name: string; priceNaira: number; monthlyNaira: number }[];
  /** When each status was reached, oldest first. */
  events: { status: ApplicationStatus; at: string }[];
};

export interface ApplicationRepository {
  findTrackedByCode(code: string): Promise<TrackedApplication | null>;
  listTrackedByPhone(phone: string): Promise<TrackedApplication[]>;
  listTrackedByAccount(accountId: string): Promise<TrackedApplication[]>;
  submit(payload: SubmitPayload): Promise<string>;
  setLotusReference(code: string, reference: string): Promise<void>;
  findSummaryByCode(code: string): Promise<ApplicationSummary | null>;
}

export const supabaseApplicationRepository: ApplicationRepository = {
  async submit(payload) {
    const { data, error } = await createAdminClient().rpc("submit_application", { p: payload });
    if (error) throw new Error(`Could not save application: ${error.message}`);
    return data as string;
  },

  async setLotusReference(code, reference) {
    const { error } = await createAdminClient().from("applications").update({ lotus_reference: reference }).eq("code", code);
    if (error) throw new Error(`Could not save LOTUS reference: ${error.message}`);
  },

  async findSummaryByCode(code) {
    const { data, error } = await createAdminClient()
      .from("applications")
      .select(
        "code, status, period_months, delivery, repayment_route, created_at, customers(full_name), application_items(price_naira, monthly_naira, devices(name))",
      )
      .eq("code", code)
      .maybeSingle();
    if (error) throw new Error(`Could not load application: ${error.message}`);
    if (!data) return null;

    const row = data as unknown as {
      code: string;
      status: string;
      period_months: number;
      delivery: "delivery" | "collection";
      repayment_route: string;
      created_at: string;
      customers: { full_name: string };
      application_items: { price_naira: number; monthly_naira: number; devices: { name: string } }[];
    };
    return {
      code: row.code,
      status: row.status,
      periodMonths: row.period_months,
      delivery: row.delivery,
      repaymentRoute: row.repayment_route,
      firstName: row.customers.full_name.trim().split(/\s+/)[0] ?? "",
      createdAt: row.created_at,
      items: row.application_items.map((i) => ({
        name: i.devices.name,
        priceNaira: i.price_naira,
        monthlyNaira: i.monthly_naira,
      })),
    };
  },

  async findTrackedByCode(code) {
    const { data, error } = await createAdminClient()
      .from("applications")
      .select(TRACKED_SELECT)
      .eq("code", code)
      .maybeSingle();
    if (error) throw new Error(`Could not load application: ${error.message}`);
    return data ? toTracked(data as unknown as TrackedRow) : null;
  },

  async listTrackedByAccount(accountId) {
    const { data, error } = await createAdminClient()
      .from("applications")
      .select(`${TRACKED_SELECT.replace("customers!inner(full_name)", "customers(full_name)")}, customer_account_applications!inner(account_id)`)
      .eq("customer_account_applications.account_id", accountId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(`Could not load applications: ${error.message}`);
    return (data as unknown as TrackedRow[]).map(toTracked);
  },

  async listTrackedByPhone(phone) {
    const { data, error } = await createAdminClient()
      .from("applications")
      .select(TRACKED_SELECT)
      .eq("customers.phone", phone)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(`Could not load applications: ${error.message}`);
    return (data as unknown as TrackedRow[]).map(toTracked);
  },
};

type TrackedRow = {
  code: string;
  status: ApplicationStatus;
  delivery: "delivery" | "collection";
  period_months: number;
  repayment_route: string;
  created_at: string;
  customers: { full_name: string };
  application_items: { price_naira: number; monthly_naira: number; devices: { name: string } }[];
  application_events: { id: number; to_status: ApplicationStatus; created_at: string }[];
};

// Customer-safe columns only: no address, email or notes. The phone filter uses the inner join.
const TRACKED_SELECT =
  "code, status, delivery, period_months, repayment_route, created_at, customers!inner(full_name), application_items(price_naira, monthly_naira, devices(name)), application_events(id, to_status, created_at)";

function toTracked(r: TrackedRow): TrackedApplication {
  return {
    code: r.code,
    status: r.status,
    delivery: r.delivery,
    periodMonths: r.period_months,
    repaymentRoute: r.repayment_route,
    firstName: r.customers.full_name.trim().split(/\s+/)[0] ?? "",
    createdAt: r.created_at,
    items: r.application_items.map((i) => ({
      name: i.devices.name,
      priceNaira: i.price_naira,
      monthlyNaira: i.monthly_naira,
    })),
    events: [...r.application_events].sort((x, y) => x.id - y.id).map((e) => ({ status: e.to_status, at: e.created_at })),
  };
}
