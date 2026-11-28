import type { Metadata } from "next";
import { PageHead } from "@/components/page-parts";
import { DeviceBrowser } from "@/components/device-browser";
import { listDevices } from "@/server/services/catalogue";

export const metadata: Metadata = { title: "Devices | ADFP" };

export default async function DevicesPage() {
  const devices = await listDevices();
  return (
    <main className="flex-1">
      <PageHead
        kicker="Devices"
        title="Choose your device"
        intro="T2 SIM and data included. Amounts are indicative."
      />
      <div className="mx-auto w-full max-w-6xl px-5 pb-16 pt-2">
        <DeviceBrowser devices={devices} />
      </div>
    </main>
  );
}
