import { type PricedDevice, REPAYMENT_PERIODS, isPriced, monthlyAmount } from "./pricing";

export const DEVICE_CATEGORIES = ["phone", "tablet", "laptop", "business"] as const;
export type DeviceCategory = (typeof DEVICE_CATEGORIES)[number];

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

/** Rounded monthly amount for each repayment period, or null when the device has no price yet. */
export function monthlyByPeriod(device: Device): Record<number, number> | null {
  if (!devicePriced(device)) return null;
  const priced = toPricedDevice(device);
  return Object.fromEntries(REPAYMENT_PERIODS.map((m) => [m, Math.round(monthlyAmount(priced, m))]));
}
