import Link from "next/link";
import { type Device, monthlyByPeriod } from "@/domain/device";
import { formatNaira } from "@/domain/pricing";

export function DeviceCard({ device }: { device: Device }) {
  const monthly = monthlyByPeriod(device);
  return (
    <Link
      href={`/devices/${device.id}`}
      className="flex flex-col overflow-hidden rounded-3xl border border-brand-line bg-white transition hover:shadow-lg"
    >
      <div
        className="flex h-44 items-center justify-center text-lg font-extrabold text-brand-indigo/60"
        style={{ background: device.tintColor ?? "var(--color-brand-soft)" }}
      >
        {device.categoryLabel}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {device.flag && (
          <span
            className="w-fit rounded-full px-3 py-1 text-xs font-extrabold text-white"
            style={{ background: device.flagColor ?? "var(--color-brand-indigo)" }}
          >
            {device.flag}
          </span>
        )}
        <h2 className="text-lg font-extrabold text-brand-ink">{device.name}</h2>
        <p className="text-sm text-brand-body">{device.shortDescription}</p>
        <p className="mt-auto pt-3 text-sm font-bold text-brand-indigo">
          {monthly
            ? `${formatNaira(monthly[24])} / month over 24 months`
            : (device.price.availabilityNote ?? "Price coming soon")}
        </p>
      </div>
    </Link>
  );
}
