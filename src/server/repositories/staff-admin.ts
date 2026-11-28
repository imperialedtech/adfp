import "server-only";
import type { ApplicationStatus, StaffRole } from "@/domain/status";
import { createUserClient } from "./supabase-clients";

export type Totals = {
  applications: number;
  applicationsLast7Days: number;
  awaitingLotus: number;
  unhandledMessages: number;
  pendingOrganisations: number;
  outOfStockDevices: number;
};

export type EventRow = { id: number; code: string; from: ApplicationStatus | null; to: ApplicationStatus; role: StaffRole | null; source: string; at: string };
export type AuditRow = { id: number; role: StaffRole | null; action: string; entity: string; entityId: string | null; at: string };

const fail = (what: string, message: string): never => {
  throw new Error(`${what}: ${message}`);
};

export const staffAdminRepository = {
  async totals(): Promise<Totals> {
    const supabase = await createUserClient();
    const head = { count: "exact", head: true } as const;
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const [all, week, lotus, leads, orgs, stock] = await Promise.all([
      supabase.from("applications").select("id", head),
      supabase.from("applications").select("id", head).gte("created_at", weekAgo),
      supabase.from("applications").select("id", head).eq("status", "with_lotus"),
      supabase.from("leads").select("id", head).eq("handled", false),
      supabase.from("organisations").select("id", head).eq("status", "pending"),
      supabase.from("device_prices").select("id", head).is("effective_to", null).eq("stock", "out_of_stock"),
    ]);
    for (const r of [all, week, lotus, leads, orgs, stock]) if (r.error) fail("Could not load totals", r.error.message);
    return {
      applications: all.count ?? 0,
      applicationsLast7Days: week.count ?? 0,
      awaitingLotus: lotus.count ?? 0,
      unhandledMessages: leads.count ?? 0,
      pendingOrganisations: orgs.count ?? 0,
      outOfStockDevices: stock.count ?? 0,
    };
  },

  async recentEvents(limit: number): Promise<EventRow[]> {
    const { data, error } = await (await createUserClient())
      .from("application_events")
      .select("id, from_status, to_status, actor_role, source, created_at, applications(code)")
      .order("id", { ascending: false })
      .limit(limit);
    if (error) fail("Could not load activity", error.message);
    return (data ?? []).map((e) => ({
      id: e.id,
      code: (e.applications as unknown as { code: string } | null)?.code ?? "",
      from: e.from_status as ApplicationStatus | null,
      to: e.to_status as ApplicationStatus,
      role: e.actor_role as StaffRole | null,
      source: e.source,
      at: e.created_at,
    }));
  },

  async recentAudit(limit: number): Promise<AuditRow[]> {
    const { data, error } = await (await createUserClient())
      .from("audit_log")
      .select("id, actor_role, action, entity, entity_id, created_at")
      .order("id", { ascending: false })
      .limit(limit);
    if (error) fail("Could not load audit log", error.message);
    return (data ?? []).map((a) => ({
      id: a.id,
      role: a.actor_role as StaffRole | null,
      action: a.action,
      entity: a.entity,
      entityId: a.entity_id,
      at: a.created_at,
    }));
  },
};
