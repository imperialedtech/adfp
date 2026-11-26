import Link from "next/link";
import { canApplyFor } from "@/domain/application";
import { type Device, monthlyByPeriod } from "@/domain/device";
import { formatNaira } from "@/domain/pricing";
import { AddToApplicationButton } from "@/components/bag";
import { DeviceImage } from "@/components/device-image";

export function DeviceCard({ device }: { device: Device }) {
  const monthly = monthlyByPeriod(device);
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-brand-line bg-white transition hover:shadow-lg">
      <Link href={`/devices/${device.id}`} aria-label={`View ${device.name}`}>
        <DeviceImage device={device} />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {device.flag && (
          <span
            className="w-fit rounded-full px-3 py-1 text-xs font-extrabold text-white"
            style={{ background: device.flagColor ?? "var(--color-brand-indigo)" }}
          >
            {device.flag}
          </span>
        )}
        <h2 className="text-lg font-extrabold text-brand-ink">
          <Link href={`/devices/${device.id}`}>{device.name}</Link>
        </h2>
        <p className="text-sm text-brand-body">{device.shortDescription}</p>
        <p className="mt-auto pt-3 text-sm font-bold text-brand-indigo">
          {monthly
            ? `${formatNaira(monthly[24])} / month over 24 months`
            : (device.price.availabilityNote ?? "Price coming soon")}
        </p>
        <div className="flex gap-2 pt-2">
          {canApplyFor(device) && <AddToApplicationButton deviceId={device.id} />}
          <Link
            href={`/devices/${device.id}`}
            className="rounded-full px-4 py-2 text-sm font-extrabold text-brand-indigo hover:bg-brand-lilac"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
