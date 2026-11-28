"use client";

import Link from "next/link";
import { useState } from "react";

export function MobileMenu({ items }: { items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-brand-line text-brand-indigo"
      >
        <span aria-hidden className="text-xl leading-none">{open ? "×" : "☰"}</span>
      </button>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="absolute inset-x-0 top-full border-b border-brand-line bg-white px-5 py-4 shadow-lg"
        >
          <ul className="flex flex-col gap-1">
            {items.map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 font-bold text-brand-ink hover:bg-brand-soft">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/account" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 font-bold text-brand-indigo hover:bg-brand-soft">
                Log in
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
