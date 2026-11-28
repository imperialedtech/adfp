import Link from "next/link";
import Image from "next/image";
import { FAQ, PARTNERS } from "@/content/site";
import { PARTNER_LOGOS } from "@/content/logos";

export function PageHead({ kicker, title, intro }: { kicker: string; title: string; intro?: string }) {
  return (
    <section className="relative overflow-hidden bg-brand-soft px-5 py-12">
      <div aria-hidden className="drift pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-teal-tint blur-3xl" />
      <div className="relative mx-auto max-w-6xl">
        <p className="rise text-sm font-extrabold uppercase tracking-wide text-brand-teal">{kicker}</p>
        <h1 className="rise mt-1 text-3xl font-extrabold text-brand-indigo sm:text-4xl" style={{ "--d": "70ms" } as React.CSSProperties}>{title}</h1>
        {intro && <p className="rise mt-3 max-w-2xl text-lg text-brand-body" style={{ "--d": "140ms" } as React.CSSProperties}>{intro}</p>}
      </div>
    </section>
  );
}

export function Band({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <section className={`px-5 py-16 ${className}`} style={style}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

export function Kicker({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <span className="text-sm font-extrabold uppercase tracking-wide" style={{ color: color ?? "var(--color-brand-teal)" }}>
      {children}
    </span>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "red",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "red" | "line" | "indigo" | "teal";
}) {
  const styles = {
    red: "bg-brand-red text-white hover:bg-brand-red-dark",
    indigo: "bg-brand-indigo text-white hover:bg-brand-indigo-dark",
    teal: "bg-brand-teal text-white hover:opacity-90",
    line: "border-2 border-brand-line bg-white text-brand-indigo hover:border-brand-indigo",
  }[variant];
  return (
    <Link href={href} className={`inline-block rounded-full px-6 py-3 font-extrabold transition active:scale-95 ${styles}`}>
      {children}
    </Link>
  );
}

export function FaqList({ limit }: { limit?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {FAQ.slice(0, limit).map((item) => (
        <details key={item.q} className="group rounded-2xl border border-brand-line bg-white p-5 transition-shadow open:shadow-md hover:border-brand-indigo/40">
          <summary className="cursor-pointer list-none font-extrabold text-brand-ink marker:content-none">
            <span className="flex items-center justify-between gap-4">
              {item.q}
              <span aria-hidden className="text-brand-teal transition group-open:rotate-45">+</span>
            </span>
          </summary>
          <p className="mt-3 leading-relaxed text-brand-body">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export function PartnerCards() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {PARTNERS.map((p) => (
        <article
          key={p.name}
          className="lift flex flex-col gap-4 rounded-3xl border border-brand-line bg-white p-6"
        >
          {(() => {
            const logo = PARTNER_LOGOS.find((l) => l.name === p.name);
            return logo ? (
              <Image src={`/images/${logo.file}`} alt="" width={logo.w} height={logo.h} unoptimized loading="eager" className="h-9 w-auto self-start object-contain" />
            ) : null;
          })()}
          <h3 className="text-xl font-extrabold text-brand-ink">{p.name}</h3>
          <span
            className="w-fit rounded-full px-3 py-1 text-sm font-extrabold"
            style={{ background: p.tint, color: p.color }}
          >
            {p.role}
          </span>
          <p className="leading-relaxed text-brand-body">{p.summary}</p>
          <ul className="flex flex-col gap-2 text-sm text-brand-body">
            {p.points.map((b) => (
              <li key={b} className="flex gap-2">
                <span aria-hidden style={{ color: p.color }}>✓</span>
                {b}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
