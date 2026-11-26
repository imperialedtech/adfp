import { PriceForm } from "@/components/portal/price-form";
import { RowAction } from "@/components/portal/row-action";
import { portalCard } from "@/components/portal/ui";
import { requireStaff } from "@/server/auth/session";
import { listAdminDevices } from "@/server/services/portal-programme";
import { setDeviceActiveAction } from "../actions";

export default async function DevicesAdminPage() {
  const session = await requireStaff(["iet_admin"]);
  const devices = await listAdminDevices(session);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Devices and prices</h1>
      <p className="mt-2 max-w-2xl text-brand-body">
        Changing a price keeps the old one as history. The 12 and 18 month amounts are derived from the 24-month figure
        until LOTUS Bank confirms its rates.
      </p>
      <div className="mt-6 flex flex-col gap-5">
        {devices.map((d) => (
          <section key={d.id} aria-label={d.name} className={`${portalCard} ${d.active ? "" : "opacity-70"}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{d.name}</h2>
                <p className="text-sm text-brand-muted">
                  {d.categoryLabel}
                  {!d.retail && " · business device"}
                  {!d.active && " · hidden from the website"}
                </p>
              </div>
              <RowAction
                action={setDeviceActiveAction}
                args={{ deviceId: d.id, active: !d.active }}
                label={d.active ? "Hide from website" : "Show on website"}
                tone={d.active ? "danger" : "default"}
              />
            </div>
            <PriceForm deviceId={d.id} price={d.price} />
          </section>
        ))}
      </div>
    </main>
  );
}
