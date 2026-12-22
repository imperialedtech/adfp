"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const PEOPLE = [
  { label: "Salaried staff", file: "man.webp", position: "50% 40%", repay: "Deducted from your salary", who: "Office and company staff, public servants, health and university workers." },
  { label: "Teachers", file: "teacher.webp", position: "50% 25%", repay: "Salary deduction, or direct debit if you work for yourself", who: "Teachers and lecturers." },
  { label: "Self-employed", file: "creator.webp", position: "50% 20%", repay: "Direct debit from your account", who: "Traders, creators, freelancers, riders, drivers and artisans." },
  { label: "Parents", file: "child.webp", position: "45% 40%", repay: "Salary deduction or direct debit", who: "Buying a device for school." },
];

/** Who the programme is for. Moves to the next group by itself; choosing one restarts the clock. */
export function AudienceShowcase() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const person = PEOPLE[index];

  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setIndex((index + 1) % PEOPLE.length), 4000);
    return () => clearTimeout(id);
  }, [index, playing]);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr] lg:items-stretch">
      <div role="group" aria-label="Who are you?" className="relative flex flex-col gap-3">
        {PEOPLE.map((p, i) => (
          <button
            key={p.label}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className="flex flex-1 items-center justify-between gap-3 rounded-2xl border-2 border-white/20 p-5 text-left text-lg font-extrabold text-white transition aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-brand-indigo-dark"
          >
            {p.label}
            <span aria-hidden>→</span>
          </button>
        ))}
        <button type="button" onClick={() => setPlaying((p) => !p)} className="self-start text-sm font-bold text-brand-lilac underline motion-reduce:hidden lg:absolute lg:-bottom-8 lg:left-0">
          {playing ? "Pause" : "Play"}
        </button>
      </div>
      <div className="relative min-h-[28rem] overflow-hidden rounded-3xl bg-brand-indigo">
        {PEOPLE.map((p, i) => (
          <Image
            key={p.file}
            src={`/images/${p.file}`}
            alt={i === index ? p.label : ""}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            style={{ objectPosition: p.position }}
            className={`object-cover transition-all duration-700 motion-reduce:transition-none ${i === index ? "scale-100 opacity-100" : "scale-110 opacity-0"}`}
          />
        ))}
        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-1 rounded-2xl bg-white p-5 text-brand-indigo-dark">
          <b className="text-xs uppercase tracking-wide text-brand-teal">How you repay</b>
          <b className="text-lg">{person.repay}</b>
          <span className="text-sm">{person.who}</span>
        </div>
      </div>
    </div>
  );
}
