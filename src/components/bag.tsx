"use client";

import Link from "next/link";
import { toggleDevice, useApply } from "@/lib/apply-store";

export function AddToApplicationButton({ deviceId, className = "" }: { deviceId: string; className?: string }) {
  const { bag } = useApply();
  const on = bag.includes(deviceId);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => toggleDevice(deviceId)}
      className={`rounded-full px-4 py-2 text-sm font-extrabold ${
        on ? "border-2 border-brand-line bg-white text-brand-indigo" : "bg-brand-red text-white hover:bg-brand-red-dark"
      } ${className}`}
    >
      {on ? "Added ✓" : "Add to application"}
    </button>
  );
}

export function BagLink() {
  const { bag } = useApply();
  return (
    <Link href="/apply" className="text-sm font-bold text-brand-indigo" aria-label={`My application, ${bag.length} devices`}>
      My application{bag.length > 0 && <span className="ml-1 rounded-full bg-brand-indigo px-2 py-0.5 text-xs text-white">{bag.length}</span>}
    </Link>
  );
}
