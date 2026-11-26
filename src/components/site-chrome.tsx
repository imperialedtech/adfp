import Link from "next/link";
import { BagLink } from "@/components/bag";

const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/devices", label: "Devices" },
  { href: "/track", label: "Track" },
  { href: "/organisations", label: "For organisations" },
  { href: "/faq", label: "FAQ" },
];

export function SampleDataBanner() {
  return (
    <div role="note" className="bg-brand-gold px-4 py-2 text-center text-sm font-bold text-brand-ink">
      Demo version: devices, prices and applications shown here are sample data, not real offers.
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-brand-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-brand-indigo">
          ADFP
        </Link>
        <nav aria-label="Main" className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm font-semibold text-brand-body">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-brand-indigo">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/account" className="text-sm font-bold text-brand-indigo">
          Log in
        </Link>
        <BagLink />
        <Link
          href="/eligibility"
          className="rounded-full bg-brand-red px-4 py-2 text-sm font-extrabold text-white hover:bg-brand-red-dark"
        >
          Check eligibility
        </Link>
      </div>
    </header>
  );
}

const FOOTER_COLUMNS = [
  {
    title: "Programme",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/devices", label: "Devices" },
      { href: "/eligibility", label: "Check eligibility" },
      { href: "/track", label: "Track my application" },
      { href: "/partners", label: "The partners" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { href: "/organisations", label: "For organisations" },
      { href: "/champions", label: "Become a Champion" },
      { href: "/faq", label: "FAQ" },
      { href: "/help", label: "Help and contact" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-brand-indigo-dark px-5 py-10 text-sm text-brand-lilac">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <b className="text-xl text-white">ADFP</b>
            <p className="mt-1 text-xs">Affordable Devices Financing Program</p>
            <p className="mt-3 max-w-xs leading-relaxed">
              Quality devices, fair monthly payments and data that works from day one, for every working Nigerian.
            </p>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <b className="text-white">{col.title}</b>
              <ul className="mt-3 flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <hr className="border-white/10" />
        <div className="flex flex-wrap justify-between gap-4 text-xs leading-relaxed">
          <p className="max-w-3xl">
            Credit is provided by LOTUS Bank, subject to eligibility and approval. Monthly amounts are examples; your
            amount depends on the device, repayment period and credit decision. Devices are supplied and supported by
            Imperial EdTech. SIM and data are provided by T2 Mobile. [Final credit disclosure wording to be approved by
            LOTUS Bank.]
          </p>
          <span className="flex gap-4">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
