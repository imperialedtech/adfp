import "server-only";
import type { Device, DeviceCategory, DeviceSpec, StockStatus } from "@/domain/device";
import { createPublicClient } from "./supabase-clients";

/** The seam for the catalogue: swap the implementation at migration, callers do not change. */
export interface DeviceRepository {
  list(): Promise<Device[]>;
  get(id: string): Promise<Device | null>;
}

type PriceRow = {
  price_naira: number;
  was_price_naira: number | null;
  monthly24_naira: number;
  fixed_monthly: boolean;
  stock: StockStatus;
  availability_note: string | null;
};

type DeviceRow = {
  id: string;
  category: DeviceCategory;
  category_label: string;
  name: string;
  short_description: string;
  flag: string | null;
  flag_color: string | null;
  tint_color: string | null;
  image_key: string | null;
  image_url: string | null;
  specs: DeviceSpec[];
  good_for: string[];
  retail: boolean;
  device_prices: PriceRow[];
};

const COLUMNS = `id, category, category_label, name, short_description, flag, flag_color, tint_color,
  image_key, image_url, specs, good_for, retail,
  device_prices(price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)`;

function toDevice(row: DeviceRow): Device {
  const p = row.device_prices[0];
  return {
    id: row.id,
    category: row.category,
    categoryLabel: row.category_label,
    name: row.name,
    shortDescription: row.short_description,
    flag: row.flag,
    flagColor: row.flag_color,
    tintColor: row.tint_color,
    imageKey: row.image_key,
    imageUrl: row.image_url,
    specs: row.specs,
    goodFor: row.good_for,
    retail: row.retail,
    price: {
      priceNaira: p?.price_naira ?? 0,
      wasPriceNaira: p?.was_price_naira ?? null,
      monthly24Naira: p?.monthly24_naira ?? 0,
      fixedMonthly: p?.fixed_monthly ?? false,
      stock: p?.stock ?? "coming_soon",
      availabilityNote: p?.availability_note ?? null,
    },
  };
}

export const supabaseDeviceRepository: DeviceRepository = {
  async list() {
    const { data, error } = await createPublicClient()
      .from("devices")
      .select(COLUMNS)
      .is("device_prices.effective_to", null)
      .order("sort_order")
      .overrideTypes<DeviceRow[], { merge: false }>();
    if (error) throw new Error(`Could not load devices: ${error.message}`);
    return data.map(toDevice);
  },

  async get(id) {
    const { data, error } = await createPublicClient()
      .from("devices")
      .select(COLUMNS)
      .eq("id", id)
      .is("device_prices.effective_to", null)
      .maybeSingle<DeviceRow>();
    if (error) throw new Error(`Could not load device: ${error.message}`);
    return data ? toDevice(data) : null;
  },
};
