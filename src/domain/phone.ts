/** Nigerian mobile numbers, stored in one canonical form: +234 followed by 10 digits. */

const CANONICAL = /^\+234[789][01]\d{8}$/;

/** Returns the canonical number, or null when the input is not a Nigerian mobile number. */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-().]/g, "");
  let candidate: string;
  if (/^0\d{10}$/.test(digits)) candidate = "+234" + digits.slice(1);
  else if (/^234\d{10}$/.test(digits)) candidate = "+" + digits;
  else if (/^\+234\d{10}$/.test(digits)) candidate = digits;
  else return null;
  return CANONICAL.test(candidate) ? candidate : null;
}

/** For display only: +2348031182290 becomes 0803 118 2290. */
export function formatPhone(canonical: string): string {
  const local = "0" + canonical.slice(4);
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}
