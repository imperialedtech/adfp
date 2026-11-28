import Image from "next/image";
import Link from "next/link";
import { PARTNER_LOGOS } from "@/content/logos";
import { BagLink } from "@/components/bag";
import { MobileMenu } from "@/components/mobile-menu";

const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/devices", label: "Devices" },
  { href: "/track", label: "Track" },
  { href: "/organisations", label: "For organisations" },
  { href: "/faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-brand-line bg-white/90 backdrop-blur">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-brand-indigo">
          ADFP
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-x-6 text-sm font-semibold text-brand-body">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors hover:text-brand-indigo">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/account" className="hidden text-sm font-bold text-brand-indigo md:inline">
            Log in
          </Link>
          <span className="hidden sm:inline">
            <BagLink />
          </span>
          <Link
            href="/eligibility"
            className="rounded-full bg-brand-red px-4 py-2 text-sm font-extrabold text-white transition hover:bg-brand-red-dark active:scale-95"
          >
            Check eligibility
          </Link>
          <MobileMenu items={NAV} />
        </div>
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
            <p className="mt-3 max-w-xs leading-relaxed">Quality devices. Fair monthly payments. Data from day one.</p>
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
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-brand-lilac">Our partners</span>
          {PARTNER_LOGOS.map((l) => (
            <Link key={l.name} href="/partners" className="flex h-12 items-center rounded-xl bg-white px-4">
              <Image src={`/images/${l.file}`} alt={l.name} width={l.w} height={l.h} unoptimized loading="eager" className="h-6 w-auto object-contain" />
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-4 text-xs leading-relaxed">
          <p className="max-w-3xl">
            Credit by LOTUS Bank, subject to approval. Monthly amounts are indicative. Devices by Imperial EdTech. SIM and
            data by T2 Mobile.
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
