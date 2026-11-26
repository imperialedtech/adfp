import type { Metadata } from "next";
import { DeviceCard } from "@/components/device-card";
import { listDevices } from "@/server/services/catalogue";

export const metadata: Metadata = { title: "Devices | ADFP" };

export default async function DevicesPage() {
  const devices = await listDevices();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Choose your device</h1>
      <p className="mt-2 max-w-2xl text-brand-body">
        Every device comes with a T2 SIM and data. Monthly amounts are sample figures until LOTUS Bank confirms rates.
      </p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {devices.map((d) => (
          <DeviceCard key={d.id} device={d} />
        ))}
      </div>
    </main>
  );
}
