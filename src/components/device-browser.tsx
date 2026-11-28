"use client";

import { useMemo, useState } from "react";
import { DeviceCard } from "@/components/device-card";
import { Reveal } from "@/components/reveal";
import { type Device, type DeviceCategory, monthlyByPeriod } from "@/domain/device";

const CATEGORIES: { id: DeviceCategory | "all"; label: string }[] = [
  { id: "all", label: "All devices" },
  { id: "laptop", label: "Laptops" },
  { id: "phone", label: "Phones" },
  { id: "tablet", label: "Tablets" },
  { id: "business", label: "Mini PCs" },
];

const BUDGETS = [
  { id: "any", label: "Any budget", test: () => true },
  { id: "low", label: "Under ₦10,000", test: (m: number) => m < 10_000 },
  { id: "mid", label: "₦10,000 to ₦20,000", test: (m: number) => m >= 10_000 && m <= 20_000 },
  { id: "high", label: "Over ₦20,000", test: (m: number) => m > 20_000 },
] as const;

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "low", label: "Monthly price: low to high" },
  { id: "high", label: "Monthly price: high to low" },
  { id: "name", label: "Name: A to Z" },
] as const;

const monthly24 = (d: Device) => monthlyByPeriod(d)?.[24] ?? null;

function matchesSearch(d: Device, q: string): boolean {
  if (!q) return true;
  const hay = [d.name, d.shortDescription, d.categoryLabel, d.flag ?? "", ...d.goodFor, ...d.specs.map((s) => s.value)]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function DeviceBrowser({ devices }: { devices: Device[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DeviceCategory | "all">("all");
  const [budget, setBudget] = useState<(typeof BUDGETS)[number]["id"]>("any");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("featured");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: devices.length };
    for (const d of devices) c[d.category] = (c[d.category] ?? 0) + 1;
    return c;
  }, [devices]);

  const shown = useMemo(() => {
    const test = BUDGETS.find((b) => b.id === budget)!.test;
    const list = devices.filter((d) => {
      if (category !== "all" && d.category !== category) return false;
      if (inStockOnly && d.price.stock !== "in_stock") return false;
      if (budget !== "any") {
        const m = monthly24(d);
        if (m === null || !test(m)) return false;
      }
      return matchesSearch(d, query.trim());
    });
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "low" || sort === "high") {
      const dir = sort === "low" ? 1 : -1;
      // Unpriced devices go last either way.
      return [...list].sort((a, b) => {
        const x = monthly24(a), y = monthly24(b);
        if (x === null && y === null) return 0;
        if (x === null) return 1;
        if (y === null) return -1;
        return (x - y) * dir;
      });
    }
    return list;
  }, [devices, category, inStockOnly, budget, query, sort]);

  const filtered = category !== "all" || budget !== "any" || inStockOnly || query.trim() !== "";
  const reset = () => {
    setQuery("");
    setCategory("all");
    setBudget("any");
    setInStockOnly(false);
  };

  const radioRow = (checked: boolean) =>
    `flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm font-bold transition ${
      checked ? "bg-brand-indigo text-white" : "text-brand-ink hover:bg-brand-lilac"
    }`;

  const filters = (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-2 text-sm font-extrabold text-brand-ink">Category</legend>
        <div className="flex flex-col gap-1">
          {CATEGORIES.filter((c) => c.id === "all" || counts[c.id]).map((c) => (
            <label key={c.id} className={radioRow(category === c.id)}>
              <input type="radio" name="category" className="sr-only" checked={category === c.id} onChange={() => setCategory(c.id)} />
              <span>{c.label}</span>
              <span className={`text-xs ${category === c.id ? "text-brand-lilac" : "text-brand-muted"}`}>{counts[c.id]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-extrabold text-brand-ink">Monthly budget</legend>
        <div className="flex flex-col gap-1">
          {BUDGETS.map((b) => (
            <label key={b.id} className={radioRow(budget === b.id)}>
              <input type="radio" name="budget" className="sr-only" checked={budget === b.id} onChange={() => setBudget(b.id)} />
              <span>{b.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-3 text-sm font-bold text-brand-ink">
        <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="h-4 w-4 accent-[var(--color-brand-indigo)]" />
        In stock only
      </label>
      {filtered && (
        <button type="button" onClick={reset} className="w-fit text-sm font-extrabold text-brand-red">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mt-2">
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted">⌕</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search devices, e.g. laptop, 4G, teaching"
          aria-label="Search devices"
          className="w-full rounded-full border-2 border-brand-line bg-white py-3 pl-10 pr-4 text-base"
        />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside aria-label="Filters">
          <details className="rounded-2xl border border-brand-line bg-white p-4 lg:hidden">
            <summary className="cursor-pointer font-extrabold text-brand-indigo">
              Filters{filtered ? " (on)" : ""}
            </summary>
            <div className="mt-4">{filters}</div>
          </details>
          <div className="sticky top-24 hidden rounded-2xl border border-brand-line bg-white p-5 lg:block">{filters}</div>
        </aside>

        <section aria-label="Devices">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-brand-body" aria-live="polite">
              {shown.length} {shown.length === 1 ? "device" : "devices"}
              {query.trim() && <> for “{query.trim()}”</>}
            </p>
            <label className="flex items-center gap-2 text-sm font-bold text-brand-body">
              Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="rounded-xl border-2 border-brand-line bg-white px-3 py-2 font-normal">
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {shown.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-brand-line bg-white p-10 text-center">
              <h2 className="text-xl font-extrabold text-brand-ink">No devices match</h2>
              <p className="mt-2 text-brand-body">Try a different search or clear the filters.</p>
              <button type="button" onClick={reset} className="mt-4 rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white">
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((d, i) => (
                <Reveal key={d.id} delay={(i % 3) * 70}>
                  <DeviceCard device={d} />
                </Reveal>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
