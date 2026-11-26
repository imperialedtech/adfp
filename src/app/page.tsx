import { Band, ButtonLink, FaqList, Kicker, PartnerCards } from "@/components/page-parts";
import { DeviceCard } from "@/components/device-card";
import { HOME_STEPS, SECTORS } from "@/content/site";
import { formatNaira } from "@/domain/pricing";
import { monthlyByPeriod } from "@/domain/device";
import { listDevices } from "@/server/services/catalogue";
import Image from "next/image";
import Link from "next/link";

export default async function Home() {
  const devices = await listDevices();
  const featured = devices.slice(0, 4);
  const lowest = devices
    .map((d) => monthlyByPeriod(d)?.[24])
    .filter((m): m is number => typeof m === "number" && m > 0)
    .sort((a, b) => a - b)[0];

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="bg-brand-soft px-5 py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
         <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full bg-brand-teal-tint px-3 py-1 text-sm font-extrabold text-brand-teal">
            Now open to working Nigerians in every sector
          </span>
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-brand-indigo sm:text-6xl">
            Get the device you need now. Pay <span className="text-brand-red">small-small</span> every month.
          </h1>
          <p className="max-w-2xl text-lg text-brand-body">
            A quality smartphone, tablet or laptop with a T2 SIM and data already inside. LOTUS Bank spreads the cost
            into monthly payments from your salary or business account.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/eligibility">Check if you qualify →</ButtonLink>
            <ButtonLink href="/devices" variant="line">
              See devices and prices
            </ButtonLink>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-bold text-brand-ink">
            <li>✓ Takes about 2 minutes</li>
            <li>✓ No collateral</li>
            <li>✓ 1-year local warranty</li>
          </ul>
          {lowest && (
            <p className="w-fit rounded-2xl bg-brand-indigo px-5 py-3 text-white">
              <span className="block text-xs font-semibold text-brand-lilac">Monthly payments from</span>
              <span className="text-2xl font-extrabold">{formatNaira(lowest)}</span>
              <span className="ml-2 text-xs text-brand-lilac">sample figure</span>
            </p>
          )}
         </div>
          <div className="relative hidden h-[28rem] overflow-hidden rounded-3xl lg:block">
            <Image
              src="/images/office.webp"
              alt="Three women working on laptops around an office table"
              fill
              priority
              sizes="40vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Partners strip */}
      <section className="border-y border-brand-line px-5 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-3 text-sm text-brand-body">
          <span className="font-bold">Brought to you by three Nigerian partners</span>
          <span><b className="text-brand-ink">Imperial EdTech</b> · Devices, set-up and support</span>
          <span><b className="text-brand-ink">LOTUS Bank</b> · Financing and repayments</span>
          <span><b className="text-brand-ink">T2 Mobile</b> · SIM, data and connectivity</span>
        </div>
      </section>

      {/* How it works */}
      <Band>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <Kicker>How it works</Kicker>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">
              From “I need a device” to working on it, in four steps.
            </h2>
          </div>
          <Link href="/how-it-works" className="font-extrabold text-brand-indigo">
            More about how it works →
          </Link>
        </div>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_STEPS.map((s) => (
            <li key={s.n} className="flex flex-col gap-3 rounded-3xl p-6" style={{ background: s.bg }}>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl font-extrabold text-white"
                style={{ background: s.fg }}
              >
                {s.n}
              </span>
              <h3 className="text-lg font-extrabold text-brand-ink">{s.title}</h3>
              <p className="text-brand-body">{s.body}</p>
              <span className="mt-auto text-sm font-extrabold" style={{ color: s.fg }}>
                {s.note}
              </span>
            </li>
          ))}
        </ol>
      </Band>

      {/* Devices */}
      <Band className="bg-brand-soft">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Kicker color="var(--color-brand-red)">Devices</Kicker>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">Devices people are choosing.</h2>
          </div>
          <Link href="/devices" className="font-extrabold text-brand-indigo">
            See all devices →
          </Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((d) => (
            <DeviceCard key={d.id} device={d} />
          ))}
        </div>
        <p className="mt-6 text-sm text-brand-muted">
          Prices shown are sample figures. Your final monthly amount depends on the repayment period and LOTUS Bank’s
          credit decision.
        </p>
      </Band>

      {/* Who it's for */}
      <Band>
        <Kicker color="var(--color-brand-orange)">Who it’s for</Kicker>
        <h2 className="mt-1 max-w-2xl text-3xl font-extrabold text-brand-ink">
          Built for everyone who works, wherever they work.
        </h2>
        <p className="mt-3 max-w-2xl text-lg text-brand-body">
          Salaried or self-employed, in a classroom, a shop or online. If you earn a regular income, there is a way to
          repay.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["teacher.webp", "A teacher in front of her class", "Teachers and lecturers"],
            ["man.webp", "A young man working on a laptop", "Office and company staff"],
            ["creator.webp", "A smiling man holding a laptop", "Freelancers and creators"],
            ["child.webp", "A child laughing while using a tablet", "Parents buying for school"],
          ].map(([file, alt, caption]) => (
            <figure key={file} className="relative h-56 overflow-hidden rounded-3xl bg-brand-sand">
              <Image src={`/images/${file}`} alt={alt} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-brand-indigo-dark/80 px-3 py-2 text-sm font-bold text-white">
                {caption}
              </figcaption>
            </figure>
          ))}
        </div>
        <ul className="mt-8 flex flex-wrap gap-3">
          {SECTORS.map((s) => (
            <li key={s.label} className="rounded-full px-4 py-2 font-bold" style={{ background: s.bg, color: s.fg }}>
              {s.label}
            </li>
          ))}
        </ul>
      </Band>

      {/* Eligibility CTA */}
      <Band className="bg-brand-indigo">
        <div className="max-w-2xl text-white">
          <Kicker color="#7FE3E4">Eligibility check</Kicker>
          <h2 className="mt-1 text-3xl font-extrabold">See if you qualify in about two minutes.</h2>
          <p className="mt-3 text-lg text-brand-lilac">
            Four quick questions. No ID, BVN or bank details needed at this stage, and it won’t affect your credit
            record.
          </p>
          <div className="mt-6">
            <ButtonLink href="/eligibility">Start the check →</ButtonLink>
          </div>
        </div>
      </Band>

      {/* Partners */}
      <Band>
        <Kicker color="var(--color-brand-indigo)">The partnership</Kicker>
        <h2 className="mb-8 mt-1 max-w-2xl text-3xl font-extrabold text-brand-ink">
          One offer, three partners, each doing what they do best.
        </h2>
        <PartnerCards />
      </Band>

      {/* Champions */}
      <Band className="bg-brand-orange-tint">
        <div className="max-w-2xl">
          <Kicker color="var(--color-brand-orange)">ADFP Champions</Kicker>
          <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">
            Know people who need a device? Become a Champion.
          </h2>
          <p className="mt-3 text-lg text-brand-body">
            Union reps, school administrators, market leaders and HR officers help their people sign up, and earn a
            reward for every device that is funded.
          </p>
          <div className="mt-6">
            <Link
              href="/champions"
              className="inline-block rounded-full bg-brand-orange-bright px-6 py-3 font-extrabold text-white"
            >
              Become a Champion →
            </Link>
          </div>
        </div>
      </Band>

      {/* FAQ */}
      <Band>
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <Kicker>Questions</Kicker>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">Your questions, answered.</h2>
            <div className="mt-6 rounded-2xl bg-brand-teal-tint p-6">
              <b>Still not sure?</b>
              <p className="mt-1 text-brand-body">Talk to a real person, Monday to Saturday, 8am to 6pm.</p>
              <div className="mt-4">
                <ButtonLink href="/help" variant="teal">
                  Get help
                </ButtonLink>
              </div>
            </div>
          </div>
          <div>
            <FaqList limit={5} />
            <Link href="/faq" className="mt-4 inline-block font-extrabold text-brand-indigo">
              See all questions →
            </Link>
          </div>
        </div>
      </Band>

      {/* Organisations */}
      <Band className="bg-brand-soft">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <Kicker color="var(--color-brand-indigo)">For organisations · free to join</Kicker>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">Bring ADFP to your staff or members.</h2>
            <p className="mt-3 text-lg text-brand-body">
              Employers, associations, HR platforms, schools, universities and public bodies register once. We agree
              how repayments are collected, then give you a sign-up link and code for your people.
            </p>
          </div>
          <div className="rounded-3xl border border-brand-line bg-white p-7">
            <b className="text-lg">What your organisation gets</b>
            <ul className="mt-4 flex flex-col gap-2 text-brand-body">
              <li>✓ Your own sign-up link and code</li>
              <li>✓ Repayments through payroll, HR app, bursary or IPPIS</li>
              <li>✓ Monthly reports on sign-ups and deliveries</li>
            </ul>
            <div className="mt-5">
              <ButtonLink href="/organisations" variant="indigo">
                Register your organisation →
              </ButtonLink>
            </div>
          </div>
        </div>
      </Band>
    </main>
  );
}
