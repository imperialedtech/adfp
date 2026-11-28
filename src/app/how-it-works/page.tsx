import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/page-parts";
import { Reveal } from "@/components/reveal";
import { HOW_IT_WORKS } from "@/content/site";
import { monthlyByPeriod } from "@/domain/device";
import { formatNaira } from "@/domain/pricing";
import { getDevice } from "@/server/services/catalogue";

export const metadata: Metadata = { title: "How it works | ADFP" };

export default async function HowItWorksPage() {
  const example = await getDevice("aelia");
  const monthly = example ? monthlyByPeriod(example) : null;

  return (
    <main className="flex-1">
      <PageHead
        kicker="How it works"
        title="How ADFP works"
        intro="From checking you qualify to using your device, here is every step and who looks after it."
      />
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-12">
        <ol className="flex flex-col gap-5">
          {HOW_IT_WORKS.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 60} className="lift flex gap-5 rounded-3xl border border-brand-line bg-white p-6">
              <span
                className="flex h-11 w-11 flex-none items-center justify-center rounded-xl font-extrabold text-white"
                style={{ background: s.color }}
              >
                {s.n}
              </span>
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-brand-ink">{s.title}</h2>
                  <span
                    className="rounded-full px-3 py-1 text-sm font-extrabold"
                    style={{ background: s.tint, color: s.color }}
                  >
                    {s.who}
                  </span>
                </div>
                <p className="mt-2 text-brand-body">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>

        {example && monthly && (
          <section aria-labelledby="example" className="mt-4 rounded-3xl border border-brand-line bg-white p-6">
            <h2 id="example" className="text-lg font-extrabold text-brand-ink">
              Example: {example.name}
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              Indicative amounts. LOTUS Bank confirms your rate and monthly payment before you sign.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left tabular-nums">
                <thead className="text-sm text-brand-muted">
                  <tr>
                    <th className="py-2 font-semibold">Repayment period</th>
                    <th className="font-semibold">Monthly payment</th>
                    <th className="font-semibold">Total you repay</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(monthly).map(([months, amount]) => (
                    <tr key={months} className="border-t border-brand-line">
                      <td className="py-3 font-bold">{months} months</td>
                      <td className="font-extrabold text-brand-indigo">{formatNaira(amount)}</td>
                      <td>{formatNaira(amount * Number(months))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href="/eligibility">Check if you qualify →</ButtonLink>
              <ButtonLink href="/devices" variant="line">
                Browse devices
              </ButtonLink>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
