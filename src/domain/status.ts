/**
 * Application status workflow. Each step is owned by exactly one partner role.
 * Mirrors the reference design: LOTUS decides, IET sets up and delivers, T2 activates.
 */

export const STAFF_ROLES = ["iet_admin", "lotus_officer", "t2_desk", "partnerships"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STATUSES = [
  "with_lotus",
  "approved",
  "device_setup",
  "sim_active",
  "out_for_delivery",
  "delivered",
  "declined",
] as const;
export type ApplicationStatus = (typeof STATUSES)[number];

type Step = {
  /** Role allowed to perform this step. */
  owner: StaffRole;
  next: ApplicationStatus;
  /** Button label shown to the owner. */
  label: string;
  /** Whether the owner may decline instead of advancing. */
  canDecline: boolean;
};

const STEPS: Partial<Record<ApplicationStatus, Step>> = {
  with_lotus: { owner: "lotus_officer", next: "approved", label: "Approve financing", canDecline: true },
  approved: { owner: "iet_admin", next: "device_setup", label: "Mark device set up", canDecline: false },
  device_setup: { owner: "t2_desk", next: "sim_active", label: "Activate T2 SIM", canDecline: false },
  sim_active: { owner: "iet_admin", next: "out_for_delivery", label: "Mark out for delivery", canDecline: false },
  out_for_delivery: { owner: "iet_admin", next: "delivered", label: "Mark delivered", canDecline: false },
};

export class TransitionError extends Error {}

/** The next step for a status, or null when the application is finished. */
export function nextStep(status: ApplicationStatus): Step | null {
  return STEPS[status] ?? null;
}

export function canAdvance(status: ApplicationStatus, role: StaffRole): boolean {
  return nextStep(status)?.owner === role;
}

export function canDecline(status: ApplicationStatus, role: StaffRole): boolean {
  const step = nextStep(status);
  return Boolean(step && step.canDecline && step.owner === role);
}

/** Returns the new status, or throws when the role may not do this step. */
export function advance(status: ApplicationStatus, role: StaffRole): ApplicationStatus {
  const step = nextStep(status);
  if (!step) throw new TransitionError(`No further step from "${status}"`);
  if (step.owner !== role) throw new TransitionError(`Role "${role}" cannot move an application from "${status}"`);
  return step.next;
}

export function decline(status: ApplicationStatus, role: StaffRole): ApplicationStatus {
  if (!canDecline(status, role)) throw new TransitionError(`Role "${role}" cannot decline from "${status}"`);
  return "declined";
}
