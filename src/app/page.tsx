import { Band, ButtonLink, FaqList, Kicker } from "@/components/page-parts";
import { Reveal } from "@/components/reveal";
import { Carousel } from "@/components/carousel";
import { PricePicker } from "@/components/price-picker";
import { HomeHero } from "@/components/home-hero";
import { ProductTile } from "@/components/product-tile";
import { StepTabs } from "@/components/step-tabs";
import { AudienceShowcase } from "@/components/audience-showcase";
import { JoinTabs } from "@/components/join-tabs";
import { monthlyByPeriod } from "@/domain/device";
import { listDevices } from "@/server/services/catalogue";
import Image from "next/image";
import Link from "next/link";

const FEATURES = [
  { title: "Delivery or collection", line: "To your door or a LOTUS branch", icon: "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" },
  { title: "Secure credit", line: "By LOTUS Bank, subject to approval", icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4" },
  { title: "Support Mon to Sat", line: "8am to 6pm, a person replies", icon: "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3zM20 19c0 1.5-2 2-5 2" },
  { title: "1-year warranty", line: "Local repairs and support", icon: "M20 12a8 8 0 1 1-3-6.2M20 4v5h-5" },
];

const BRANDS = [
  { name: "Imperial EdTech", file: "IET.png", w: 190, h: 32 },
  { name: "Rev", file: null, w: 0, h: 0 },
  { name: "MobiWire", file: null, w: 0, h: 0 },
  { name: "LOTUS Bank", file: "LOTUS.svg", w: 90, h: 36 },
  { name: "T2 Mobile", file: "T2.svg", w: 56, h: 44 },
];

function SectionHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-extrabold text-brand-ink">{title}</h2>
        {sub && <p className="text-sm text-brand-muted">{sub}</p>}
      </div>
      {sub && (
        <Link href="/devices" className="text-sm font-bold text-brand-heading">
          View All →
        </Link>
      )}
    </div>
  );
}

const INCLUDED = [
  { big: "1", title: "Year warranty", line: "Local repairs and support.", fg: "#C8102E" },
  { big: "IET", title: "Set-up included", line: "Windows, updates and apps installed.", fg: "#C2410C" },
  { big: "0", title: "Collateral needed", line: "No guarantor either.", fg: "#0B6466" },
  { big: "SIM", title: "Help getting connected", line: "Activate your SIM at your nearest T2 Mobile outlet.", fg: "#9A5B00" },
  { big: "✓", title: "Delivery or collection", line: "Delivered to you, or collected from a LOTUS branch.", fg: "#22128C" },
  { big: "?", title: "A person to talk to", line: "Monday to Saturday, 8am to 6pm.", fg: "#1D4F7A" },
];

const SUPPORT = [
  ["Set up before you get it", "Windows, updates and apps installed."],
  ["Repairs under warranty", "1-year warranty with local repairs. [Confirm warranty terms.]"],
  ["Help when you ask", "Send a message and we reply within one working day."],
];

export default async function Home() {
  const devices = await listDevices();
  const priced = devices.flatMap((d) => {
    const monthly = monthlyByPeriod(d);
    return monthly ? [{ id: d.id, name: d.name, monthly }] : [];
  });

  const popular = devices.slice(0, 4);
  const discounted = devices.filter((d) => d.price.wasPriceNaira && d.price.wasPriceNaira > d.price.priceNaira && d.price.priceNaira > 0);
  const deals = (discounted.length >= 2 ? discounted : devices.slice(4).length ? devices.slice(4) : devices).slice(0, 4).map((d) => {
    const was = d.price.wasPriceNaira;
    const pct = was && was > d.price.priceNaira ? Math.round((1 - d.price.priceNaira / was) * 100) : 0;
    return { d, badge: pct > 0 ? { text: `-${pct}%`, color: "var(--color-brand-red)" } : undefined };
  });

  return (
    <main className="flex-1">
      {/* Hero */}
      <HomeHero />

      {/* Feature strip */}
      <section aria-label="Why ADFP" className="px-5 pt-6">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-4 rounded-2xl border border-brand-line bg-surface p-5 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex items-center gap-3">
              <span aria-hidden className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand-lilac-tint text-brand-heading">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={f.icon} /></svg>
              </span>
              <span className="text-sm">
                <b className="block text-brand-ink">{f.title}</b>
                <span className="text-brand-muted">{f.line}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Popular devices */}
      <Band>
        <SectionHead title="Popular Smartphones & Devices" sub="Discover the most loved devices by our customers." />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {popular.map((d) => (
            <ProductTile key={d.id} device={d} />
          ))}
        </div>
      </Band>

      {/* Offer banner */}
      <section className="px-5">
        <div className="relative mx-auto grid max-w-6xl items-center overflow-hidden rounded-3xl text-white md:grid-cols-[1fr_1.2fr]" style={{ background: "linear-gradient(110deg, #0b0728, #22128c 60%, #3526b0)" }}>
          <div className="relative z-10 p-8 sm:p-12">
            <p className="text-lg text-brand-lilac/90">Pay small-small</p>
            <h2 className="mt-1 text-4xl font-extrabold sm:text-5xl">Up to 24 months</h2>
            <p className="mt-2 text-lg text-brand-lilac/90">to pay, on every device</p>
            <Link href="/devices" className="btn mt-6 inline-block rounded-full bg-white px-7 py-3 font-extrabold text-brand-heading hover:bg-brand-lilac">
              Shop Deals →
            </Link>
          </div>
          <div className="relative h-56 md:h-72">
            {["rev-orion.webp", "phone1.webp", "rev-tablet.webp"].map((f, k) => (
              <div key={f} className="float absolute h-full w-1/2" style={{ left: `${k * 24}%`, "--d": `${k * 400}ms` } as React.CSSProperties}>
                <Image src={`/images/${f}`} alt="" fill sizes="30vw" className="object-contain drop-shadow-2xl" />
              </div>
            ))}
          </div>
          <p aria-hidden className="absolute right-8 top-6 hidden -rotate-6 text-2xl italic text-white/80 lg:block" style={{ fontFamily: "cursive" }}>
            Better.<br />Faster.<br />Smarter.
          </p>
        </div>
      </section>

      {/* Shop by brand */}
      <Band>
        <SectionHead title="Shop by Brand" />
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {BRANDS.map((b) => (
            <li key={b.name}>
              <Link href="/devices" className="lift flex h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-brand-line bg-surface p-3">
                {b.file ? (
                  <Image src={`/images/${b.file}`} alt="" width={b.w} height={b.h} unoptimized className="h-8 w-auto object-contain" />
                ) : (
                  <span className="text-xl font-extrabold tracking-tight text-brand-heading">{b.name}</span>
                )}
                <span className="text-xs font-semibold text-brand-body">{b.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Band>

      {/* Best deals */}
      <section className="px-5 pb-16">
        <div className="mx-auto max-w-6xl">
          <SectionHead title="Best Deals" sub="Top offers. Limited time only." />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {deals.map(({ d, badge }) => (
              <ProductTile key={d.id} device={d} badge={badge} />
            ))}
          </div>
        </div>
      </section>

      {/* What comes with a device */}
      <Band className="overflow-hidden bg-brand-soft">
        <Reveal>
          <Kicker>Every device comes with</Kicker>
          <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">More than the box.</h2>
        </Reveal>
        <Reveal className="mt-6">
          <Carousel label="What your device comes with">
            {INCLUDED.map((c) => (
              <div key={c.title} className="flex w-full flex-col gap-3 rounded-3xl border border-brand-line bg-surface p-7" style={{ "--accent": c.fg } as React.CSSProperties}>
                <span className="accent-text text-6xl font-extrabold leading-none">{c.big}</span>
                <h3 className="text-xl font-extrabold text-brand-ink">{c.title}</h3>
                <p className="text-brand-body">{c.line}</p>
              </div>
            ))}
          </Carousel>
        </Reveal>
      </Band>

      {/* How it works */}
      <Band>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <Kicker>How it works</Kicker>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">
              Four steps to your device.
            </h2>
          </div>
          <Link href="/how-it-works" className="font-extrabold text-brand-heading">
            See the details →
          </Link>
        </div>
        <StepTabs />
      </Band>

      {/* Monthly price picker */}
      {priced.length > 0 && (
        <Band className="bg-brand-soft">
          <Reveal>
            <Kicker color="var(--color-brand-red)">What would I pay?</Kicker>
            <h2 className="mt-1 mb-6 text-3xl font-extrabold text-brand-ink">See your monthly price.</h2>
            <PricePicker devices={priced} />
            <p className="mt-4 text-sm text-brand-muted">Amounts are indicative. LOTUS Bank confirms yours.</p>
          </Reveal>
        </Band>
      )}

      {/* Technical support */}
      <section id="support" className="scroll-mt-20 px-5 py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <Kicker>Technical support</Kicker>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">You are not on your own.</h2>
            <p className="mt-3 text-lg text-brand-body">Imperial EdTech sets up your device and supports it after you get it.</p>
            <ul className="mt-6 flex flex-col gap-4">
              {SUPPORT.map(([title, line], i) => (
                <li key={title} className="flex gap-4">
                  <span aria-hidden className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-teal font-extrabold text-white">{i + 1}</span>
                  <span>
                    <b className="block text-brand-ink">{title}</b>
                    <span className="text-brand-body">{line}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/help" variant="teal">Get technical support</ButtonLink>
              <ButtonLink href="/faq" variant="line">Read the FAQ</ButtonLink>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="relative h-80 overflow-hidden rounded-[2rem] shadow-2xl shadow-brand-indigo/20 sm:h-[26rem]">
              <Image src="/images/factory.webp" alt="Technicians testing computers at a software testing and quality control line" fill sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Who it's for */}
      <Band className="bg-brand-band">
        <Kicker color="#FF9760">Who it’s for</Kicker>
        <h2 className="mt-1 mb-6 text-3xl font-extrabold text-white">Built for everyone who works.</h2>
        <AudienceShowcase />
      </Band>

      {/* FAQ */}
      <Band>
        <Reveal className="grid gap-10 lg:grid-cols-2">
          <div>
            <Kicker>Questions</Kicker>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-ink">Questions?</h2>
            <div className="mt-6">
              <ButtonLink href="/help" variant="line">Talk to a person</ButtonLink>
            </div>
          </div>
          <div>
            <FaqList limit={5} />
            <Link href="/faq" className="mt-4 inline-block font-extrabold text-brand-heading">
              All questions →
            </Link>
          </div>
        </Reveal>
      </Band>

      {/* Organisations and Champions */}
      <Band className="bg-brand-soft">
        <Kicker color="var(--heading)">For organisations and Champions</Kicker>
        <h2 className="mt-1 mb-6 text-3xl font-extrabold text-brand-ink">Bring ADFP to your people.</h2>
        <JoinTabs />
      </Band>

      {/* Stay connected */}
      <section className="px-5 pb-12">
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 overflow-hidden rounded-3xl p-8 text-white sm:p-10 md:grid-cols-2" style={{ background: "linear-gradient(110deg, #0b0728, #16112e 55%, #22128c)" }}>
          <div>
            <h2 className="text-2xl font-extrabold">Stay Connected</h2>
            <p className="mt-1 text-sm text-brand-lilac/80">Get the latest updates, offers and new arrivals.</p>
            <form action="/signup" method="get" className="mt-5 flex max-w-md items-center gap-2 rounded-full border border-white/20 bg-white/10 p-1.5 pl-5">
              <label htmlFor="stay-email" className="sr-only">Email address</label>
              <input id="stay-email" name="email" type="email" required placeholder="Your email address" className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none" />
              <button type="submit" aria-label="Sign up" className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand-red font-extrabold hover:bg-brand-red-dark">→</button>
            </form>
          </div>
          <div className="relative hidden h-40 md:block">
            <Image src="/images/phone1.webp" alt="" fill sizes="30vw" className="object-contain drop-shadow-2xl" />
            <p aria-hidden className="absolute right-2 top-2 -rotate-6 text-2xl italic text-white/80" style={{ fontFamily: "cursive" }}>Your Next Device<br />Awaits</p>
          </div>
        </div>
      </section>
    </main>
  );
}
