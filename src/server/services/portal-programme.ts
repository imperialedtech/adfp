import "server-only";
import { z } from "zod";
import { checkPriceChange } from "@/domain/device";
import {
  canManageProgramme,
  canReadChampionsAndInbox,
  canReadOrganisations,
  canViewRepayments,
} from "@/domain/permissions";
import { type OrganisationStatus, orgCodeFromName } from "@/domain/programme";
import { buildReport, type Report } from "@/domain/reports";
import { toCsv } from "@/lib/csv";
import { formatPhone } from "@/domain/phone";
import type { StaffSession } from "@/server/auth/session";
import { type QueueRow, supabaseStaffRepository as staff } from "@/server/repositories/staff";
import {
  type AdminDeviceRow,
  type ChampionRow,
  type LeadRow,
  type OrganisationRow,
  supabaseStaffProgrammeRepository as programme,
} from "@/server/repositories/staff-programme";
import { listQueue } from "@/server/services/portal";

export type { AdminDeviceRow, ChampionRow, LeadRow, OrganisationRow };
export type MutationResult = { ok: true } | { ok: false; error: "not_allowed" | "invalid_input" | "failed"; message?: string };

const NOT_ALLOWED = { ok: false, error: "not_allowed" } as const;
const INVALID = { ok: false, error: "invalid_input" } as const;
const id = z.uuid();

async function run(session: StaffSession, action: string, entity: string, entityId: string, detail: Record<string, unknown>, fn: () => Promise<void>): Promise<MutationResult> {
  try {
    await fn();
    await staff.logAudit(action, entity, entityId, detail);
    return { ok: true };
  } catch {
    return { ok: false, error: "failed" };
  }
}

// ---------------------------------------------------------------- organisations
export async function listOrganisations(session: StaffSession): Promise<OrganisationRow[]> {
  return canReadOrganisations(session.role) ? programme.listOrganisations() : [];
}

export async function setOrganisationStatus(session: StaffSession, orgId: string, status: OrganisationStatus): Promise<MutationResult> {
  if (!canManageProgramme(session.role)) return NOT_ALLOWED;
  if (!id.safeParse(orgId).success || !["pending", "active", "suspended"].includes(status)) return INVALID;
  return run(session, `organisation_${status}`, "organisation", orgId, {}, async () => {
    await programme.setOrganisationStatus(orgId, status);
    if (status === "active") {
      const org = (await programme.listOrganisations()).find((o) => o.id === orgId);
      if (org) await programme.ensureOrganisationCode(orgId, orgCodeFromName(org.name));
    }
  });
}

// ---------------------------------------------------------------- Champions
export async function listChampions(session: StaffSession): Promise<ChampionRow[]> {
  return canReadChampionsAndInbox(session.role) ? programme.listChampions() : [];
}

export async function setChampionActive(session: StaffSession, championId: string, active: boolean): Promise<MutationResult> {
  if (!canManageProgramme(session.role)) return NOT_ALLOWED;
  if (!id.safeParse(championId).success) return INVALID;
  return run(session, active ? "champion_activated" : "champion_deactivated", "champion", championId, {}, () =>
    programme.setChampionActive(championId, active),
  );
}

// ---------------------------------------------------------------- inbox
export async function listLeads(session: StaffSession): Promise<LeadRow[]> {
  return canReadChampionsAndInbox(session.role) ? programme.listLeads() : [];
}

export async function setLeadHandled(session: StaffSession, leadId: string, handled: boolean): Promise<MutationResult> {
  if (!canReadChampionsAndInbox(session.role)) return NOT_ALLOWED;
  if (!id.safeParse(leadId).success) return INVALID;
  try {
    await programme.setLeadHandled(leadId, handled);
    return { ok: true };
  } catch {
    return { ok: false, error: "failed" };
  }
}

// ---------------------------------------------------------------- devices and prices
const priceSchema = z.object({
  deviceId: z.string().regex(/^[a-z0-9-]+$/),
  priceNaira: z.number().int().min(0).max(100_000_000),
  wasPriceNaira: z.number().int().min(0).max(100_000_000).nullable(),
  monthly24Naira: z.number().int().min(0).max(10_000_000),
  fixedMonthly: z.boolean(),
  stock: z.enum(["in_stock", "out_of_stock", "coming_soon"]),
  availabilityNote: z.string().trim().max(120).nullable(),
});

export async function listAdminDevices(session: StaffSession): Promise<AdminDeviceRow[]> {
  return canManageProgramme(session.role) ? programme.listAdminDevices() : [];
}

export async function changeDevicePrice(session: StaffSession, raw: unknown): Promise<MutationResult> {
  if (!canManageProgramme(session.role)) return NOT_ALLOWED;
  const parsed = priceSchema.safeParse(raw);
  if (!parsed.success) return INVALID;
  const { deviceId, ...change } = parsed.data;
  const problem = checkPriceChange(change);
  if (problem) return { ok: false, error: "invalid_input", message: problem };
  return run(session, "changed_price", "device", deviceId, { ...change }, () => programme.changePrice(deviceId, change));
}

export async function setDeviceActive(session: StaffSession, deviceId: string, active: boolean): Promise<MutationResult> {
  if (!canManageProgramme(session.role)) return NOT_ALLOWED;
  if (!/^[a-z0-9-]+$/.test(deviceId)) return INVALID;
  return run(session, active ? "device_shown" : "device_hidden", "device", deviceId, {}, () => programme.setDeviceActive(deviceId, active));
}

// ---------------------------------------------------------------- reports and exports
/** Reports use only rows this role may already see, so masking carries through to the numbers. */
export async function getReport(session: StaffSession): Promise<Report> {
  const rows = await listQueue(session);
  const today = new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
  return buildReport(rows, today);
}

/** CSV of the applications this role can see. Every export is written to the audit log. */
export async function exportApplicationsCsv(session: StaffSession): Promise<string> {
  const rows: QueueRow[] = await listQueue(session);
  await staff.logAudit("exported_applications", "application", "csv", { rows: rows.length });
  return toCsv(
    ["Code", "Received", "Status", "Customer", "Phone", "State", "Devices"],
    rows.map((r) => [r.code, r.createdAt, r.status, r.customerName, r.masked ? r.customerPhone : formatPhone(r.customerPhone), r.state, r.devices]),
  );
}

// ---------------------------------------------------------------- repayments (sample until LOTUS data)
export type RepaymentRow = { code: string; customer: string; devices: string; monthlyNaira: number; periodMonths: number };

export async function listRepayments(session: StaffSession): Promise<RepaymentRow[]> {
  if (!canViewRepayments(session.role)) return [];
  return (await listQueue(session))
    .filter((r) => r.status === "delivered" && r.monthlyNaira !== null)
    .map((r) => ({ code: r.code, customer: r.customerName, devices: r.devices, monthlyNaira: r.monthlyNaira ?? 0, periodMonths: r.periodMonths }));
}
