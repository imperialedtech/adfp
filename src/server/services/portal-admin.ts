import "server-only";
import { canManageTeam } from "@/domain/permissions";
import type { StaffSession } from "@/server/auth/session";
import { type AdminAccountRow, customerAccounts } from "@/server/repositories/customer-accounts";
import { type AuditRow, type EventRow, type Totals, staffAdminRepository as admin } from "@/server/repositories/staff-admin";

export type AdminOverview = {
  totals: Totals;
  accounts: { total: number; recent: AdminAccountRow[] };
  events: EventRow[];
  audit: AuditRow[];
};

/** Everything in one place, for IET administrators only. Returns null for any other role. */
export async function getAdminOverview(session: StaffSession): Promise<AdminOverview | null> {
  if (!canManageTeam(session.role)) return null;
  const [totals, accounts, events, audit] = await Promise.all([
    admin.totals(),
    customerAccounts.listForAdmin(15),
    admin.recentEvents(15),
    admin.recentAudit(30),
  ]);
  return { totals, accounts, events, audit };
}
