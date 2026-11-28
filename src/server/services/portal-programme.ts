import "server-only";
import { z } from "zod";
import { BADGE_COLORS, CATEGORY_LABELS, DEVICE_CATEGORIES, DEVICE_IMAGES, TINT_COLORS, checkPriceChange, newDeviceId } from "@/domain/device";
import {
  canManageProgramme,
  canReadChampionsAndInbox,
  canReadOrganisations,
  canViewRepayments,
} from "@/domain/permissions";
import { type OrganisationStatus, orgCodeFromName } from "@/domain/programme";
import { buildReport, type Report } from "@/domain/reports";
import { toCsv } from "@/lib/csv";
import { publicEnv } from "@/lib/env";
import { removeDeviceImage, storeDeviceImage } from "@/server/repositories/device-images";
import { formatPhone } from "@/domain/phone";
import type { StaffSession } from "@/server/auth/session";
import { type QueueRow, supabaseStaffRepository as staff } from "@/server/repositories/staff";
import {
  type AdminDeviceRow,
  type ChampionRow,
  type LeadRow,
  type DeviceInput,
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

const oneOf = (list: readonly { value: string }[]) => z.enum(list.map((c) => c.value) as [string, ...string[]]).nullable();
const detailsSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum(DEVICE_CATEGORIES),
  shortDescription: z.string().trim().max(200),
  flag: z.string().trim().max(30).nullable(),
  flagColor: oneOf(BADGE_COLORS),
  tintColor: oneOf(TINT_COLORS),
  imageKey: z.enum(DEVICE_IMAGES.map((i) => i.key) as [string, ...string[]]).nullable(),
  // Only photos we stored ourselves are accepted, never an arbitrary address.
  imageUrl: z
    .string()
    .max(500)
    .refine((u) => u.startsWith(`${publicEnv().NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/device-images/`))
    .nullable(),
  specs: z.array(z.object({ label: z.string().trim().min(1).max(40), value: z.string().trim().min(1).max(120) })).max(20),
  goodFor: z.array(z.string().trim().min(1).max(30)).max(6),
  retail: z.boolean(),
  sortOrder: z.number().int().min(0).max(1000),
});
const createSchema = z.object({ details: detailsSchema, price: priceSchema.omit({ deviceId: true }) });
const updateSchema = z.object({ deviceId: z.string().regex(/^[a-z0-9-]+$/), details: detailsSchema });

const toInput = (d: z.infer<typeof detailsSchema>): DeviceInput => ({ ...d, categoryLabel: CATEGORY_LABELS[d.category] });

export async function createDevice(session: StaffSession, raw: unknown): Promise<MutationResult> {
  if (!canManageProgramme(session.role)) return NOT_ALLOWED;
  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) return INVALID;
  const problem = checkPriceChange(parsed.data.price);
  if (problem) return { ok: false, error: "invalid_input", message: problem };
  const deviceId = newDeviceId(parsed.data.details.name);
  return run(session, "device_added", "device", deviceId, { name: parsed.data.details.name }, () =>
    programme.createDevice(deviceId, toInput(parsed.data.details), parsed.data.price),
  );
}

export async function updateDevice(session: StaffSession, raw: unknown): Promise<MutationResult> {
  if (!canManageProgramme(session.role)) return NOT_ALLOWED;
  const parsed = updateSchema.safeParse(raw);
  if (!parsed.success) return INVALID;
  const { deviceId, details } = parsed.data;
  return run(session, "device_edited", "device", deviceId, { name: details.name }, () => programme.updateDevice(deviceId, toInput(details)));
}

/** Deleting is refused once customers have applied for the device: hide it instead, so their records stay intact. */
export async function deleteDevice(session: StaffSession, deviceId: string): Promise<MutationResult> {
  if (!canManageProgramme(session.role)) return NOT_ALLOWED;
  if (!/^[a-z0-9-]+$/.test(deviceId)) return INVALID;
  const photo = await programme.getImageUrl(deviceId);
  try {
    await programme.deleteDevice(deviceId);
  } catch (e) {
    const inUse = e instanceof Error && /foreign key/i.test(e.message);
    return {
      ok: false,
      error: "failed",
      message: inUse ? "Customers have applied for this device, so it can't be deleted. Hide it from the website instead." : undefined,
    };
  }
  if (photo) await removeDeviceImage(photo);
  await staff.logAudit("device_deleted", "device", deviceId, {});
  return { ok: true };
}

const PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/** True when the first bytes really are a JPEG, PNG or WebP, whatever the file claims to be. */
function looksLikeImage(b: Buffer, type: keyof typeof PHOTO_TYPES): boolean {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  return b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP";
}

export type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Uploads a device photo (JPEG, PNG or WebP, up to 2 MB) and returns its public address. */
export async function uploadDevicePhoto(session: StaffSession, file: unknown): Promise<UploadResult> {
  if (!canManageProgramme(session.role)) return { ok: false, message: "You are not allowed to do that." };
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a photo first." };
  const type = file.type as keyof typeof PHOTO_TYPES;
  if (!(type in PHOTO_TYPES)) return { ok: false, message: "Use a JPEG, PNG or WebP photo." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, message: "The photo is over 2 MB. Make it smaller and try again." };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!looksLikeImage(bytes, type)) return { ok: false, message: "That file is not a valid photo." };
  try {
    const url = await storeDeviceImage(`${crypto.randomUUID()}.${PHOTO_TYPES[type]}`, bytes, type);
    await staff.logAudit("device_photo_uploaded", "device", "-", { bytes: bytes.length });
    return { ok: true, url };
  } catch {
    return { ok: false, message: "The upload failed. Please try again." };
  }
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
