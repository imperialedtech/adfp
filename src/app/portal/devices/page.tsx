import { AddDeviceForm, AvailabilitySelect, DeleteDeviceButton, EditDeviceForm } from "@/components/portal/device-forms";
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
        Add, edit, hide or delete devices, and change what is in stock. Changing a price keeps the old one as history.
        The 12 and 18 month amounts are derived from the 24-month figure until LOTUS Bank confirms its rates.
      </p>

      <details className={`${portalCard} mt-6`}>
        <summary className="cursor-pointer text-lg font-extrabold text-brand-indigo">+ Add a device</summary>
        <div className="mt-4">
          <AddDeviceForm />
        </div>
      </details>

      <div className="mt-6 flex flex-col gap-5">
        {devices.map((d) => (
          <section key={d.id} aria-label={d.name} className={`${portalCard} ${d.active ? "" : "opacity-70"}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{d.name}</h2>
                <p className="text-sm text-brand-muted">
                  {d.categoryLabel}
                  {!d.retail && " · business device (quote on request)"}
                  {!d.active && " · hidden from the website"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {d.price && <AvailabilitySelect deviceId={d.id} price={d.price} />}
                <RowAction
                  action={setDeviceActiveAction}
                  args={{ deviceId: d.id, active: !d.active }}
                  label={d.active ? "Hide from website" : "Show on website"}
                  tone={d.active ? "danger" : "default"}
                />
                <DeleteDeviceButton deviceId={d.id} name={d.name} />
              </div>
            </div>
            <PriceForm deviceId={d.id} price={d.price} />
            <details className="mt-4 border-t border-brand-line pt-4">
              <summary className="cursor-pointer font-extrabold text-brand-indigo">Edit details, photo and specifications</summary>
              <div className="mt-4">
                <EditDeviceForm
                  deviceId={d.id}
                  details={{
                    name: d.name,
                    category: d.category,
                    shortDescription: d.shortDescription,
                    flag: d.flag,
                    flagColor: d.flagColor,
                    tintColor: d.tintColor,
                    imageKey: d.imageKey,
                    imageUrl: d.imageUrl,
                    specs: d.specs,
                    goodFor: d.goodFor,
                    retail: d.retail,
                    sortOrder: d.sortOrder,
                  }}
                />
              </div>
            </details>
          </section>
        ))}
      </div>
    </main>
  );
}
