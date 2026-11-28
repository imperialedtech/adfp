"use client";

import { useState } from "react";
import { Reveal } from "@/components/reveal";
import { DeviceCard } from "@/components/device-card";
import type { Device, DeviceCategory } from "@/domain/device";

const TABS: { id: DeviceCategory | "all"; label: string }[] = [
  { id: "all", label: "All devices" },
  { id: "laptop", label: "Laptops" },
  { id: "phone", label: "Phones" },
  { id: "tablet", label: "Tablets" },
  { id: "business", label: "Mini PCs" },
];

export function DeviceBrowser({ devices }: { devices: Device[] }) {
  const [tab, setTab] = useState<DeviceCategory | "all">("all");
  const shown = tab === "all" ? devices : devices.filter((d) => d.category === tab);
  const present = TABS.filter((t) => t.id === "all" || devices.some((d) => d.category === t.id));

  return (
    <>
      <div role="group" aria-label="Filter devices" className="mt-6 flex flex-wrap gap-2">
        {present.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-extrabold transition active:scale-95 ${
              tab === t.id ? "bg-brand-indigo text-white" : "bg-brand-lilac text-brand-indigo hover:bg-brand-line"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} devices shown
      </p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((d, i) => (
          <Reveal key={d.id} delay={(i % 3) * 80}>
            <DeviceCard device={d} />
          </Reveal>
        ))}
        {shown.length === 0 && <p className="text-brand-muted">No devices in this group yet.</p>}
      </div>
    </>
  );
}
