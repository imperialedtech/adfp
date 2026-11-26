/** Organisations, Champions and their codes. Option lists mirror the reference design's forms. */

export const ORG_TYPES = [
  "Employer or company",
  "School or university",
  "Association or union",
  "HR or payroll platform",
  "Public body",
  "Other",
] as const;

export const ORG_SIZES = ["Under 50", "50 to 250", "250 to 1,000", "Over 1,000"] as const;

export const ORG_REPAYMENT_ROUTES = ["Our own payroll", "An HR or payroll app", "IPPIS", "Bursary", "Not sure"] as const;

export const CHAMPION_REACH = ["Under 50", "50 to 200", "200 to 1,000", "Over 1,000"] as const;

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1: easy to read aloud

/** Reference such as ORG-7HQ2C. `pick` returns a random integer in [0, max): inject for tests. */
export function makeReference(prefix: string, length: number, pick: (max: number) => number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[pick(ALPHABET.length)];
  return `${prefix}-${out}`;
}

/** Sign-up code for an organisation: its name in capitals, letters only, at most 12 characters. */
export function orgCodeFromName(name: string): string {
  const letters = name
    .split(",")[0]
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .trim();
  const firstWord = letters.split(/\s+/)[0] ?? "";
  return (firstWord || "ORG").slice(0, 12);
}

export const ORG_STATUS_LABELS = { pending: "Pending", active: "Active", suspended: "Suspended" } as const;
export type OrganisationStatus = keyof typeof ORG_STATUS_LABELS;
