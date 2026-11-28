import { type PricedDevice, REPAYMENT_PERIODS, isPriced, monthlyAmount } from "./pricing";

export const DEVICE_CATEGORIES = ["phone", "tablet", "laptop", "business"] as const;
export type DeviceCategory = (typeof DEVICE_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<DeviceCategory, string> = {
  phone: "Smartphone",
  tablet: "Tablet",
  laptop: "Laptop",
  business: "Mini PC",
};

/** Built-in photos in /public/images. An uploaded photo, when present, is used instead. */
export const DEVICE_IMAGES = [
  { key: "aelia", label: "Laptop, 14 inch" },
  { key: "orion", label: "Laptop, 12 inch" },
  { key: "phone1", label: "Smartphone" },
  { key: "tab", label: "Tablet" },
  { key: "mini", label: "Mini PC" },
] as const;

export const BADGE_COLORS = [
  { value: "#22128C", label: "Indigo" },
  { value: "#C8102E", label: "Red" },
  { value: "#0E7C7E", label: "Teal" },
  { value: "#C2410C", label: "Orange" },
  { value: "#2F6B1F", label: "Green" },
  { value: "#6B2A86", label: "Plum" },
] as const;

export const TINT_COLORS = [
  { value: "#EFEBFF", label: "Lilac" },
  { value: "#FFEDE3", label: "Peach" },
  { value: "#E3F6F4", label: "Mint" },
  { value: "#FFF1D6", label: "Sand" },
  { value: "#E6F2FB", label: "Sky" },
  { value: "#E9F6E5", label: "Green" },
  { value: "#FDE8EC", label: "Rose" },
  { value: "#F3E8FB", label: "Violet" },
] as const;

/** Turns "Screen: 14 inch" lines into specs. Lines without a colon are ignored. */
export function parseSpecs(text: string): DeviceSpec[] {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const i = line.indexOf(":");
      return i > 0 ? { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() } : null;
    })
    .filter((s): s is DeviceSpec => Boolean(s && s.label && s.value));
}

export const formatSpecs = (specs: DeviceSpec[]) => specs.map((s) => `${s.label}: ${s.value}`).join("\n");

/** A short, URL-safe id from a name plus a random suffix, e.g. "rev-aelia-14-k3x9". */
export function newDeviceId(name: string, random: () => number = Math.random): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/g, "") || "device";
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const suffix = Array.from({ length: 4 }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
  return `${slug}-${suffix}`;
}

export type StockStatus = "in_stock" | "out_of_stock" | "coming_soon";

export type DeviceSpec = { label: string; value: string };

/** A catalogue device with its current price. Plain data: no database or framework types. */
export type Device = {
  id: string;
  category: DeviceCategory;
  categoryLabel: string;
  name: string;
  shortDescription: string;
  flag: string | null;
  flagColor: string | null;
  tintColor: string | null;
  imageKey: string | null;
  /** An uploaded photo. Takes priority over imageKey. */
  imageUrl: string | null;
  specs: DeviceSpec[];
  goodFor: string[];
  retail: boolean;
  price: {
    priceNaira: number;
    wasPriceNaira: number | null;
    monthly24Naira: number;
    fixedMonthly: boolean;
    stock: StockStatus;
    availabilityNote: string | null;
  };
};

export function toPricedDevice(device: Device): PricedDevice {
  return {
    price: device.price.priceNaira,
    monthly24: device.price.monthly24Naira,
    fixedMonthly: device.price.fixedMonthly,
  };
}

export function devicePriced(device: Device): boolean {
  return isPriced(toPricedDevice(device));
}

export type PriceChangeInput = {
  priceNaira: number;
  monthly24Naira: number;
  fixedMonthly: boolean;
};

/**
 * Sanity checks before a price is saved. Returns a message for the administrator, or null when fine.
 * The monthly figures are derived with a yearly rate (see pricing.ts), which cannot be negative.
 */
export function checkPriceChange(c: PriceChangeInput): string | null {
  if (c.fixedMonthly) return c.monthly24Naira > 0 ? null : "A fixed monthly plan needs a monthly amount.";
  if (c.priceNaira === 0 && c.monthly24Naira === 0) return null; // not priced yet: allowed
  if (c.priceNaira <= 0 || c.monthly24Naira <= 0) return "Enter both the price and the 24-month monthly amount, or leave both at 0.";
  if (c.monthly24Naira * 24 < c.priceNaira) return "The 24 monthly payments would add up to less than the price.";
  return null;
}

/** Rounded monthly amount for each repayment period, or null when the device has no price yet. */
export function monthlyByPeriod(device: Device): Record<number, number> | null {
  if (!devicePriced(device)) return null;
  const priced = toPricedDevice(device);
  return Object.fromEntries(REPAYMENT_PERIODS.map((m) => [m, Math.round(monthlyAmount(priced, m))]));
}
