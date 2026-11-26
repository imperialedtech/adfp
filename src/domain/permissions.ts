import { type ApplicationStatus, type StaffRole } from "./status";

export const ROLE_LABELS: Record<StaffRole, string> = {
  iet_admin: "IET administrator",
  lotus_officer: "LOTUS Bank officer",
  t2_desk: "T2 Mobile desk",
  partnerships: "Partnerships",
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  with_lotus: "With LOTUS Bank",
  approved: "Approved",
  device_setup: "Device set up",
  sim_active: "SIM active",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  declined: "Declined",
};

/** Roles that see full customer detail. Others (T2, partnerships) see masked names and phones only. */
const FULL_DETAIL_ROLES: readonly StaffRole[] = ["iet_admin", "lotus_officer"];

export function canViewFullDetail(role: StaffRole): boolean {
  return FULL_DETAIL_ROLES.includes(role);
}

/** Only IET administrators manage the team. */
export function canManageTeam(role: StaffRole): boolean {
  return role === "iet_admin";
}

export function canAddNotes(role: StaffRole): boolean {
  return canViewFullDetail(role);
}
