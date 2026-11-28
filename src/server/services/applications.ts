import "server-only";
import { applicationRoute, quote, QuoteError, canApplyFor } from "@/domain/application";
import { evaluate, isComplete } from "@/domain/eligibility";
import { normalisePhone } from "@/domain/phone";
import { type ApplicationInput, applicationSchema } from "@/lib/validation";
import {
  type ApplicationSummary,
  type SubmitPayload,
  supabaseApplicationRepository as applications,
} from "@/server/repositories/applications";
import { allow, clientIp, LIMITS } from "@/server/services/rate-limit";
import { customerAccounts } from "@/server/repositories/customer-accounts";
import { getCustomerIdentity } from "@/server/auth/customer-session";
import { supabaseDeviceRepository as devices } from "@/server/repositories/devices";
import { supabaseProgrammeRepository as programme } from "@/server/repositories/programme";

/** Bump when the consent wording changes, so every consent record names the text that was agreed. */
const CONSENT_TEXT_VERSION = "v1-draft";

export type SubmitResult =
  | { ok: true; code: string }
  | { ok: false; error: "invalid_input" | "invalid_phone" | "too_many_requests" | "device_unavailable" | "employer_unknown" };

/**
 * Creates an application from validated input. Every price is recomputed here from the
 * catalogue; the browser's figures are never used.
 */
export async function submitApplication(raw: unknown): Promise<SubmitResult> {
  const parsed = applicationSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const input: ApplicationInput = parsed.data;

  const phone = normalisePhone(input.phone);
  if (!phone) return { ok: false, error: "invalid_phone" };

  const catalogue = await devices.list();
  const chosen = input.deviceIds.map((id) => catalogue.find((d) => d.id === id));
  if (chosen.some((d) => !d || !canApplyFor(d))) return { ok: false, error: "device_unavailable" };

  let priced;
  try {
    priced = quote(chosen as NonNullable<(typeof chosen)[number]>[], input.months);
  } catch (e) {
    if (e instanceof QuoteError) return { ok: false, error: "device_unavailable" };
    throw e;
  }

  const { details } = input;
  if (details.employerId && !(await programme.isActiveEmployer(details.employerId))) {
    return { ok: false, error: "employer_unknown" };
  }
  // An optional organisation or Champion code. An unknown code is ignored rather than blocking the application.
  const referral = input.referralCode ? await programme.resolveReferralCode(input.referralCode) : null;
  const organisationId = details.employerId ?? referral?.organisationId ?? null;
  const route = applicationRoute(details.earning, Boolean(organisationId));

  const eligibility =
    input.answers && isComplete(input.answers)
      ? { answers: input.answers as Record<string, string>, result: evaluate(input.answers) }
      : null;

  const payload: SubmitPayload = {
    customer: {
      full_name: details.fullName,
      phone,
      email: details.email,
      state: details.state,
      address: details.address,
      earning_type: details.earning,
      employer_or_business:
        (details.earning === "salary" ? details.employerName : details.businessName) || null,
    },
    eligibility,
    consents: [
      { purpose: "share_with_lotus_and_t2", text_version: CONSENT_TEXT_VERSION },
      { purpose: "terms_and_privacy", text_version: CONSENT_TEXT_VERSION },
    ],
    application: {
      organisation_id: organisationId,
      champion_id: referral?.championId ?? null,
      repayment_route: route,
      period_months: input.months,
      delivery: input.delivery,
      delivery_address: input.delivery === "delivery" ? (input.deliveryAddress || details.address) : null,
      location_id: input.delivery === "collection" ? (input.locationId ?? null) : null,
      repayment_details: Object.fromEntries(
        Object.entries({ ...input.repayment, jobTitle: details.jobTitle, cac: details.cac }).filter(
          (e): e is [string, string] => Boolean(e[1]),
        ),
      ),
    },
    items: priced.lines.map((l) => ({
      device_id: l.deviceId,
      quantity: 1,
      price_naira: l.priceNaira,
      monthly_naira: l.monthlyNaira,
    })),
  };

  // Last check before anything is saved, so only near-complete attempts count against the limits.
  const withinLimits = await allow([
    { limit: LIMITS.applyPerIp, key: await clientIp() },
    { limit: LIMITS.applyPerPhone, key: phone },
  ]);
  if (!withinLimits) return { ok: false, error: "too_many_requests" };

  const code = await applications.submit(payload);

  // Signed in with an account: the new application appears there straight away.
  const who = await getCustomerIdentity();
  if (who?.account) await customerAccounts.linkByCode(who.account, code);

  // LOTUS handover is manual for now: staff pick the application up from the portal queue.
  return { ok: true, code };
}

const CODE_PATTERN = /^ADFP-[A-HJ-NP-Z2-9]{6}$/;

export async function getApplicationSummary(rawCode: string): Promise<ApplicationSummary | null> {
  const code = rawCode.trim().toUpperCase();
  if (!CODE_PATTERN.test(code)) return null;
  return applications.findSummaryByCode(code);
}
