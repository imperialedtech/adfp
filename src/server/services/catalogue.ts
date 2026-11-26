import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseDeviceRepository } from "@/server/repositories/devices";
import type { Device } from "@/domain/device";

const devices = supabaseDeviceRepository;

/** Public catalogue. Cached for a few minutes; call revalidateTag("devices") after an admin edit. */
export async function listDevices(): Promise<Device[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("devices");
  return devices.list();
}

export async function getDevice(id: string): Promise<Device | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("devices");
  return devices.get(id);
}
