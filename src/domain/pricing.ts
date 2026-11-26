/**
 * Pricing rules. Pure functions, no framework or database imports.
 *
 * ILLUSTRATIVE ONLY: the reference design derives other repayment periods from the
 * 24-month figure using one yearly rate. Real rates must come from LOTUS Bank
 * (partner document items L3 and I2). Replace this method, keep the signature.
 */

export const REPAYMENT_PERIODS = [12, 18, 24] as const;
export type RepaymentPeriod = (typeof REPAYMENT_PERIODS)[number];

export type PricedDevice = {
  /** Full cash price in naira. 0 when the device is not priced. */
  price: number;
  /** Monthly amount over 24 months in naira. */
  monthly24: number;
  /** True when the device has one fixed monthly plan, whatever the period. */
  fixedMonthly?: boolean;
};

export function isPriced(device: PricedDevice): boolean {
  return device.price > 0 || Boolean(device.fixedMonthly);
}

/** Monthly payment in naira (unrounded) for the chosen repayment period. */
export function monthlyAmount(device: PricedDevice, months: number): number {
  if (!isPriced(device)) throw new Error("Device has no price");
  if (!Number.isInteger(months) || months <= 0) throw new Error("Invalid repayment period");
  if (device.fixedMonthly) return device.monthly24;
  const yearlyRate = ((device.monthly24 * 24) / device.price - 1) / 2;
  return (device.price * (1 + (yearlyRate * months) / 12)) / months;
}

/** Total the customer repays, using the rounded monthly amount they are shown. */
export function totalRepayable(device: PricedDevice, months: number): number {
  return Math.round(monthlyAmount(device, months)) * months;
}

/** Format a naira amount, for example 16981 becomes "₦16,981". */
export function formatNaira(amount: number): string {
  return "₦" + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
