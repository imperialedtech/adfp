import Link from "next/link";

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
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-brand-indigo">
          ADFP
        </Link>
        <ul className="flex items-center gap-6 text-sm font-semibold text-brand-body">
          <li>
            <Link href="/devices" className="hover:text-brand-indigo">
              Devices
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-brand-line bg-brand-soft px-5 py-8 text-sm text-brand-muted">
      <div className="mx-auto max-w-6xl">
        ADFP is a partnership of Imperial EdTech, LOTUS Bank and T2 Mobile.
      </div>
    </footer>
  );
}
