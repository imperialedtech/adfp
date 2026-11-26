import "server-only";
import type { ApplicationStatus, StaffRole } from "@/domain/status";
import { createAdminClient, createUserClient } from "./supabase-clients";

export type QueueRow = {
  id: string;
  code: string;
  status: ApplicationStatus;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  state: string;
  devices: string;
  masked: boolean;
  periodMonths: number;
  /** Total monthly payment. Null when the role sees masked data only. */
  monthlyNaira: number | null;
};

export type ApplicationDetail = QueueRow & {
  delivery: "delivery" | "collection";
  repaymentRoute: string | null;
  email: string | null;
  address: string | null;
  employer: string | null;
  items: { name: string; priceNaira: number; monthlyNaira: number }[];
  events: {
    toStatus: ApplicationStatus;
    fromStatus: ApplicationStatus | null;
    actorRole: StaffRole | null;
    source: string;
    at: string;
  }[];
  notes: { body: string; at: string }[];
};

export type StaffMember = {
  id: string;
  email: string;
  displayName: string;
  role: StaffRole;
  disabled: boolean;
  createdAt: string;
};

/** Staff-facing data access. Reads and writes run as the signed-in person, so RLS is the second lock. */
export interface StaffRepository {
  listApplications(masked: boolean): Promise<QueueRow[]>;
  findApplication(code: string, masked: boolean): Promise<ApplicationDetail | null>;
  advance(applicationId: string, to: ApplicationStatus, note?: string): Promise<void>;
  addNote(applicationId: string, authorId: string, body: string): Promise<void>;
  logAudit(action: string, entity: string, entityId: string, detail?: Record<string, unknown>): Promise<void>;
  listStaff(): Promise<StaffMember[]>;
}

type FullRow = {
  id: string;
  code: string;
  status: ApplicationStatus;
  created_at: string;
  period_months: number;
  delivery: "delivery" | "collection";
  repayment_route: string | null;
  delivery_address: string | null;
  customers: {
    full_name: string;
    phone: string;
    email: string | null;
    state: string | null;
    address: string | null;
    employer_or_business: string | null;
  };
  application_items: { price_naira: number; monthly_naira: number; devices: { name: string } }[];
};

type MaskedRow = {
  id: string;
  code: string;
  status: ApplicationStatus;
  created_at: string;
  period_months: number;
  delivery: "delivery" | "collection";
  customer_name: string;
  customer_phone: string;
  customer_state: string | null;
  device_names: string | null;
};

const FULL_SELECT =
  "id, code, status, created_at, period_months, delivery, repayment_route, delivery_address, customers(full_name, phone, email, state, address, employer_or_business), application_items(price_naira, monthly_naira, devices(name))";
const MASKED_SELECT =
  "id, code, status, created_at, period_months, delivery, customer_name, customer_phone, customer_state, device_names";

function fromFull(r: FullRow): ApplicationDetail {
  return {
    id: r.id,
    code: r.code,
    status: r.status,
    createdAt: r.created_at,
    customerName: r.customers.full_name,
    customerPhone: r.customers.phone,
    state: r.customers.state ?? "",
    devices: r.application_items.map((i) => i.devices.name).join(", "),
    masked: false,
    periodMonths: r.period_months,
    monthlyNaira: r.application_items.reduce((sum, i) => sum + i.monthly_naira, 0),
    delivery: r.delivery,
    repaymentRoute: r.repayment_route,
    email: r.customers.email,
    address: r.delivery_address ?? r.customers.address,
    employer: r.customers.employer_or_business,
    items: r.application_items.map((i) => ({
      name: i.devices.name,
      priceNaira: i.price_naira,
      monthlyNaira: i.monthly_naira,
    })),
    events: [],
    notes: [],
  };
}

function fromMasked(r: MaskedRow): ApplicationDetail {
  return {
    id: r.id,
    code: r.code,
    status: r.status,
    createdAt: r.created_at,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    state: r.customer_state ?? "",
    devices: r.device_names ?? "",
    masked: true,
    periodMonths: r.period_months,
    monthlyNaira: null,
    delivery: r.delivery,
    repaymentRoute: null,
    email: null,
    address: null,
    employer: null,
    items: [],
    events: [],
    notes: [],
  };
}

function fail(what: string, message: string): never {
  throw new Error(`${what}: ${message}`);
}

export const supabaseStaffRepository: StaffRepository = {
  async listApplications(masked) {
    const supabase = await createUserClient();
    const { data, error } = masked
      ? await supabase.from("applications_masked").select(MASKED_SELECT).order("created_at", { ascending: false }).limit(200)
      : await supabase.from("applications").select(FULL_SELECT).order("created_at", { ascending: false }).limit(200);
    if (error) fail("Could not load applications", error.message);
    return masked ? (data as unknown as MaskedRow[]).map(fromMasked) : (data as unknown as FullRow[]).map(fromFull);
  },

  async findApplication(code, masked) {
    const supabase = await createUserClient();
    if (masked) {
      const { data, error } = await supabase.from("applications_masked").select(MASKED_SELECT).eq("code", code).maybeSingle();
      if (error) fail("Could not load application", error.message);
      return data ? fromMasked(data as unknown as MaskedRow) : null;
    }
    const { data, error } = await supabase.from("applications").select(FULL_SELECT).eq("code", code).maybeSingle();
    if (error) fail("Could not load application", error.message);
    if (!data) return null;
    const detail = fromFull(data as unknown as FullRow);

    const [events, notes] = await Promise.all([
      supabase
        .from("application_events")
        .select("from_status, to_status, actor_role, source, created_at")
        .eq("application_id", detail.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
      supabase
        .from("application_notes")
        .select("body, created_at")
        .eq("application_id", detail.id)
        .order("created_at", { ascending: false }),
    ]);
    if (events.error) fail("Could not load history", events.error.message);
    if (notes.error) fail("Could not load notes", notes.error.message);
    detail.events = events.data.map((e) => ({
      fromStatus: e.from_status as ApplicationStatus | null,
      toStatus: e.to_status as ApplicationStatus,
      actorRole: e.actor_role as StaffRole | null,
      source: e.source,
      at: e.created_at,
    }));
    detail.notes = notes.data.map((n) => ({ body: n.body, at: n.created_at }));
    return detail;
  },

  async advance(applicationId, to, note) {
    const supabase = await createUserClient();
    const { error } = await supabase.rpc("advance_application", {
      p_application_id: applicationId,
      p_to: to,
      p_note: note ?? null,
    });
    if (error) fail("Could not change status", error.message);
  },

  async addNote(applicationId, authorId, body) {
    const supabase = await createUserClient();
    const { error } = await supabase
      .from("application_notes")
      .insert({ application_id: applicationId, author_id: authorId, body });
    if (error) fail("Could not save note", error.message);
  },

  async logAudit(action, entity, entityId, detail = {}) {
    const supabase = await createUserClient();
    const { error } = await supabase.rpc("log_audit", {
      p_action: action,
      p_entity: entity,
      p_entity_id: entityId,
      p_detail: detail,
    });
    if (error) fail("Could not write audit log", error.message);
  },

  async listStaff() {
    // Profiles are read as the signed-in administrator; emails live in auth, read with the server key.
    const supabase = await createUserClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, display_name, staff_role, disabled, created_at")
      .eq("kind", "staff")
      .order("created_at");
    if (error) fail("Could not load team", error.message);

    const { data: users, error: usersError } = await createAdminClient().auth.admin.listUsers({ perPage: 200 });
    if (usersError) fail("Could not load accounts", usersError.message);
    const emails = new Map(users.users.map((u) => [u.id, u.email ?? ""]));
    return data.map((p) => ({
      id: p.id,
      email: emails.get(p.id) ?? "",
      displayName: p.display_name,
      role: p.staff_role as StaffRole,
      disabled: p.disabled,
      createdAt: p.created_at,
    }));
  },
};

/**
 * Team administration needs the service role (it creates login accounts). Only call after
 * requireStaff(["iet_admin"]).
 */
export const teamAdmin = {
  async createAccount(input: { email: string; password: string; displayName: string; role: StaffRole }): Promise<string> {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
    });
    if (error || !data.user) fail("Could not create account", error?.message ?? "unknown");
    const { error: profileError } = await admin.from("profiles").insert({
      id: data.user.id,
      kind: "staff",
      staff_role: input.role,
      display_name: input.displayName,
    });
    if (profileError) {
      await admin.auth.admin.deleteUser(data.user.id);
      fail("Could not create profile", profileError.message);
    }
    return data.user.id;
  },

  async setDisabled(userId: string, disabled: boolean): Promise<void> {
    const admin = createAdminClient();
    const { error } = await admin.from("profiles").update({ disabled }).eq("id", userId);
    if (error) fail("Could not update account", error.message);
    // Also stop the login itself, so a disabled person cannot even reach the portal.
    await admin.auth.admin.updateUserById(userId, { ban_duration: disabled ? "876000h" : "none" });
  },

  async audit(actorId: string, actorRole: StaffRole, action: string, entityId: string, detail: Record<string, unknown>) {
    const { error } = await createAdminClient()
      .from("audit_log")
      .insert({ actor_id: actorId, actor_role: actorRole, action, entity: "staff", entity_id: entityId, detail });
    if (error) fail("Could not write audit log", error.message);
  },
};
