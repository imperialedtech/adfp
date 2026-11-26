import { STATUS_LABELS } from "@/domain/permissions";
import type { ApplicationStatus } from "@/domain/status";

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  with_lotus: "bg-brand-sand text-brand-ink",
  approved: "bg-brand-teal-tint text-brand-teal",
  device_setup: "bg-brand-lilac text-brand-indigo",
  sim_active: "bg-brand-orange-tint text-brand-orange",
  out_for_delivery: "bg-brand-lilac text-brand-indigo",
  delivered: "bg-brand-teal text-white",
  declined: "bg-brand-red-tint text-brand-red",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_STYLE[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export const portalCard = "rounded-2xl border border-brand-line bg-white p-5";
export const portalInput = "w-full rounded-xl border-2 border-brand-line px-3 py-2";
export const portalButton =
  "rounded-full bg-brand-indigo px-5 py-2 font-extrabold text-white hover:bg-brand-indigo-dark disabled:opacity-50";
