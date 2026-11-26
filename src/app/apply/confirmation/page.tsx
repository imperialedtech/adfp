import type { Metadata } from "next";
import { Suspense } from "react";
import { ClearApplication } from "@/components/clear-application";
import { ButtonLink } from "@/components/page-parts";
import { formatNaira } from "@/domain/pricing";
import { getApplicationSummary } from "@/server/services/applications";

export const metadata: Metadata = { title: "Application received | ADFP", robots: { index: false } };

type Props = { searchParams: Promise<{ code?: string | string[] }> };

export default function ConfirmationPage({ searchParams }: Props) {
  return (
    <main className="flex-1 bg-brand-soft px-5 py-12">
      <div className="mx-auto max-w-2xl">
        <Suspense fallback={<p className="text-brand-muted">Loading your application…</p>}>
          <Confirmation searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Confirmation({ searchParams }: Props) {
  const raw = (await searchParams).code;
  const code = Array.isArray(raw) ? raw[0] : raw;
  const summary = code ? await getApplicationSummary(code) : null;

  if (!summary) {
    return (
      <div className="rounded-3xl border border-brand-line bg-white p-8">
        <h1 className="text-2xl font-extrabold">We couldn’t find that application</h1>
        <p className="mt-2 text-brand-body">Check the code in your message, or start a new application.</p>
        <div className="mt-5">
          <ButtonLink href="/devices" variant="indigo">
            Browse devices
          </ButtonLink>
        </div>
      </div>
    );
  }

  const monthly = summary.items.reduce((sum, i) => sum + i.monthlyNaira, 0);
  const rows = [
    ["Device", summary.items.map((i) => i.name).join(", ")],
    ["Monthly payment", `${formatNaira(monthly)} for ${summary.periodMonths} months`],
    ["Repayment", summary.repaymentRoute === "salary_deduction" ? "Salary deduction" : "LOTUS Bank direct debit"],
    ["Getting it", summary.delivery === "delivery" ? "Delivery to your address" : "Collection"],
    ["Status", "With LOTUS Bank for review"],
    ["Application code", summary.code],
  ];

  return (
    <div className="rounded-3xl border border-brand-line bg-white p-8">
      <ClearApplication />
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-teal text-3xl font-extrabold text-white" aria-hidden>
        ✓
      </span>
      <h1 className="mt-4 text-3xl font-extrabold text-brand-ink">Application received, {summary.firstName}.</h1>
      <p className="mt-2 text-brand-body">
        Your application is with LOTUS Bank for a credit decision. Keep your application code: you will need it to
        track your device.
      </p>
      <dl className="mt-6 divide-y divide-brand-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3">
            <dt className="text-brand-muted">{k}</dt>
            <dd className="text-right font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-brand-muted">
        Demo version: this is a sample application. LOTUS Bank’s decision is simulated in the partner portal.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href={`/track/${summary.code}`}>Track my device →</ButtonLink>
        <ButtonLink href="/" variant="line">
          Back to home
        </ButtonLink>
      </div>
    </div>
  );
}
