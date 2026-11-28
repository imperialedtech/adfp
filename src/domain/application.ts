import { type Device, devicePriced, monthlyByPeriod } from "./device";
import { REPAYMENT_PERIODS } from "./pricing";

export const DELIVERY_METHODS = ["delivery", "collection"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export type QuoteLine = { deviceId: string; priceNaira: number; monthlyNaira: number };
export type Quote = {
  lines: QuoteLine[];
  months: number;
  monthlyTotal: number;
  /** Total repayable using the rounded monthly amounts shown to the customer. */
  repayableTotal: number;
  cashTotal: number;
};

export class QuoteError extends Error {}

/**
 * Prices a bag of devices for a repayment period. Throws when the bag is empty, a device is not
 * priced, or the period is not offered. Used by the screen to preview and by the server to
 * recompute the real figures: the browser's numbers are never trusted.
 */
export function quote(devices: Device[], months: number): Quote {
  if (!(REPAYMENT_PERIODS as readonly number[]).includes(months)) throw new QuoteError("Invalid repayment period");
  if (devices.length === 0) throw new QuoteError("No devices selected");
  const lines = devices.map((d) => {
    if (!devicePriced(d)) throw new QuoteError(`${d.name} is not available to apply for yet`);
    const monthly = monthlyByPeriod(d)?.[months];
    if (monthly === undefined) throw new QuoteError("Invalid repayment period");
    return { deviceId: d.id, priceNaira: d.price.priceNaira, monthlyNaira: monthly };
  });
  const monthlyTotal = lines.reduce((sum, l) => sum + l.monthlyNaira, 0);
  return {
    lines,
    months,
    monthlyTotal,
    repayableTotal: monthlyTotal * months,
    cashTotal: lines.reduce((sum, l) => sum + l.priceNaira, 0),
  };
}

/** A device can be added to an application only when it is priced, retail and in stock. */
export function canApplyFor(device: Device): boolean {
  return device.retail && devicePriced(device) && device.price.stock === "in_stock";
}

export type EarningType = "salary" | "business";

/**
 * Salary deduction needs an employer that is registered with ADFP. Everyone else repays by
 * LOTUS Bank direct debit (the design offers "ask your employer to register" instead).
 */
export function applicationRoute(earning: EarningType, employerRegistered: boolean): "salary_deduction" | "direct_debit" {
  return earning === "salary" && employerRegistered ? "salary_deduction" : "direct_debit";
}
