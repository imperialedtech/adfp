import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { notFound } from "next/navigation";
import { registerInterestAction } from "@/app/programme/actions";
import { AddToApplicationButton } from "@/components/bag";
import { StockBadge } from "@/components/device-card";
import { PublicForm } from "@/components/public-form";
import { canApplyFor } from "@/domain/application";
import { DeviceImage } from "@/components/device-image";
import { monthlyByPeriod } from "@/domain/device";
import { formatNaira } from "@/domain/pricing";
import { getDevice, listDevices } from "@/server/services/catalogue";

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  return (await listDevices()).map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const device = await getDevice((await params).id);
  return { title: device ? `${device.name} | ADFP` : "Device not found | ADFP" };
}

export default async function DevicePage({ params }: Props) {
  const device = await getDevice((await params).id);
  if (!device) notFound();
  const monthly = monthlyByPeriod(device);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <Link href="/devices" className="rise mb-5 inline-block text-sm font-extrabold text-brand-indigo transition hover:-translate-x-0.5">
        ← All devices
      </Link>
      <div className="grid items-center gap-8 md:grid-cols-2">
        <div className="pop overflow-hidden rounded-3xl shadow-xl shadow-brand-indigo/10">
          <DeviceImage device={device} heightClass="h-72 sm:h-96" priority />
        </div>
        <div className="rise" style={{ "--d": "100ms" } as React.CSSProperties}>
          {device.flag && (
            <span
              className="mb-3 inline-block rounded-full px-3 py-1 text-xs font-extrabold text-white"
              style={{ background: device.flagColor ?? "var(--color-brand-indigo)" }}
            >
              {device.flag}
            </span>
          )}
          <div className="flex items-center gap-3">
            <p className="text-sm font-bold text-brand-muted">{device.categoryLabel}</p>
            <StockBadge stock={device.price.stock} />
          </div>
          <h1 className="text-3xl font-extrabold text-brand-indigo">{device.name}</h1>
          <p className="mt-2 text-brand-body">{device.shortDescription}</p>
          {canApplyFor(device) && (
            <div className="mt-5">
              <AddToApplicationButton deviceId={device.id} />
            </div>
          )}
          <ul className="mt-5 grid gap-1 text-sm font-bold text-brand-ink">
            <li>✓ T2 SIM and data included</li>
            <li>✓ Set up by IET before it reaches you</li>
            <li>✓ No collateral</li>
          </ul>
          {device.goodFor.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {device.goodFor.map((g) => (
                <li key={g} className="rounded-full bg-brand-lilac px-3 py-1 text-sm font-bold text-brand-indigo">
                  {g}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Reveal as="section" className="mt-8 rounded-3xl bg-brand-lilac p-6">
        <div role="group" aria-labelledby="pay">
        <h2 id="pay" className="text-lg font-extrabold text-brand-ink">
          Monthly payment
        </h2>
        {monthly ? (
          <dl className="mt-3 grid gap-4 sm:grid-cols-3">
            {Object.entries(monthly).map(([months, amount]) => (
              <div key={months} className="lift rounded-2xl bg-white p-4">
                <dt className="text-sm text-brand-muted">{months} months</dt>
                <dd className="text-xl font-extrabold text-brand-indigo">{formatNaira(amount)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-2 text-brand-body">{device.price.availabilityNote ?? "Price coming soon."}</p>
        )}
        {device.price.priceNaira > 0 && (
          <p className="mt-3 text-sm text-brand-muted">Cash price {formatNaira(device.price.priceNaira)}</p>
        )}
        </div>
      </Reveal>

      {!canApplyFor(device) && (
        <section aria-labelledby="interest" className="mt-8">
          <h2 id="interest" className="text-lg font-extrabold text-brand-ink">
            {!device.retail ? "Request a quote" : device.price.stock === "out_of_stock" ? "Out of stock" : "Register your interest"}
          </h2>
          <p className="mb-3 mt-1 text-brand-body">
            {!device.retail
              ? "Bulk and business orders are priced on request. Tell us what you need."
              : device.price.stock === "out_of_stock"
                ? "Leave your number and we will tell you when it is back."
                : "Not available to order yet. Leave your number and we will tell you when it is."}
          </p>
          <PublicForm
            action={registerInterestAction}
            extra={{ deviceId: device.id, kind: device.retail ? "device_interest" : "quote" }}
            submitLabel={device.retail ? "Notify me" : "Request a quote"}
            successTitle="Thanks, we have it"
            successBody="We will be in touch soon."
            fields={[
              { name: "name", label: "Your name", autoComplete: "name" },
              { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel" },
              ...(device.retail ? [] : [{ name: "message", label: "What do you need? (how many, for what)", type: "textarea" as const }]),
            ]}
          />
        </section>
      )}

      <section aria-labelledby="specs" className="mt-8">
        <h2 id="specs" className="text-lg font-extrabold text-brand-ink">
          Specifications
        </h2>
        <dl className="mt-3 divide-y divide-brand-line rounded-2xl border border-brand-line">
          {device.specs.map((s) => (
            <div key={s.label} className="grid gap-1 px-4 py-3 sm:grid-cols-3">
              <dt className="text-sm font-bold text-brand-muted">{s.label}</dt>
              <dd className="sm:col-span-2">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
