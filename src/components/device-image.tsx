import Image from "next/image";
import type { Device } from "@/domain/device";

/** Device photo on its tint. Images are transparent cut-outs in /public/images, keyed by devices.image_key. */
export function DeviceImage({
  device,
  heightClass = "h-44",
  priority = false,
}: {
  device: Pick<Device, "imageKey" | "name" | "tintColor" | "categoryLabel">;
  heightClass?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={`relative w-full ${heightClass}`}
      style={{ background: device.tintColor ?? "var(--color-brand-soft)" }}
    >
      {device.imageKey ? (
        <Image
          src={`/images/${device.imageKey}.webp`}
          alt={device.name}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-contain p-4 drop-shadow-xl"
        />
      ) : (
        <span className="flex h-full items-center justify-center text-lg font-extrabold text-brand-indigo/60">
          {device.categoryLabel}
        </span>
      )}
    </div>
  );
}
