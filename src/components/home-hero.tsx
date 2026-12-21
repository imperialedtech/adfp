"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const SLIDES = [
  { file: "phone1.webp", kicker: "New arrival", title: "Smartphones", line: "More power. More possibilities.", text: "Quality phones with fair monthly payments and data that works from day one.", href: "/devices" },
  { file: "aelia.webp", kicker: "For work and school", title: "Rev Aelia 14\"", line: "Built for every working day.", text: "Windows, updates and apps installed before it reaches you, with a 1-year warranty.", href: "/devices" },
  { file: "rev-tablet.webp", kicker: "Learn anywhere", title: "Rev Tablet", line: "Small enough to carry everywhere.", text: "Pay small-small over up to 24 months. LOTUS Bank confirms your plan.", href: "/devices" },
  { file: "rev-orion.webp", kicker: "Light and quick", title: "Rev Orion 12\"", line: "Your office, in your bag.", text: "No collateral and no guarantor. Delivered to you or collected from a LOTUS branch.", href: "/devices" },
];

const SPARKS = [6, 14, 23, 31, 42, 53, 61, 70, 78, 86, 93];

const ARROW = "M5 12h14M13 6l6 6-6 6";

/** Dark, full-width hero with one device per slide, dots and previous/next arrows. */
export function HomeHero() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const n = SLIDES.length;

  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), 5000);
    return () => clearInterval(id);
  }, [playing, n]);

  const go = (d: number) => {
    setPlaying(false);
    setI((x) => (x + d + n) % n);
  };

  return (
    <section aria-roledescription="carousel" aria-label="Featured devices" className="relative w-full overflow-hidden bg-brand-band text-white" style={{ background: "radial-gradient(120% 120% at 80% 20%, #3526b0 0%, #1b1070 45%, #0b0728 100%)" }}>
      {/* Background effects: grid, drifting colour orbs, rising sparks and a sweeping light. */}
      <div aria-hidden className="hero-grid pointer-events-none absolute inset-0" />
      <div aria-hidden className="drift pointer-events-none absolute -right-24 top-0 h-[28rem] w-[28rem] rounded-full bg-brand-teal-bright/25 blur-3xl" />
      <div aria-hidden className="drift pointer-events-none absolute -left-32 bottom-0 h-[26rem] w-[26rem] rounded-full bg-brand-red/20 blur-3xl" style={{ animationDelay: "-6s" }} />
      <div aria-hidden className="hero-sweep pointer-events-none absolute inset-0" />
      {SPARKS.map((l, k) => (
        <span key={k} aria-hidden className="hero-spark pointer-events-none absolute bottom-0 h-1.5 w-1.5 rounded-full bg-white/70" style={{ left: `${l}%`, animationDelay: `${(k * 1.3) % 7}s`, animationDuration: `${7 + (k % 4) * 2}s` }} />
      ))}
      <div className="relative mx-auto grid min-h-[30rem] max-w-7xl items-center gap-4 px-6 py-12 sm:px-12 md:min-h-[36rem] md:grid-cols-2">
        <div className="relative z-10 flex flex-col gap-4">
          {SLIDES.map((s, k) => (
            <div key={s.title} aria-hidden={k !== i} className={k === i ? "rise flex flex-col gap-4" : "hidden"}>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-teal-bright">{s.kicker}</p>
              {k === 0 ? <h1 className="text-4xl font-extrabold leading-tight sm:text-6xl">{s.title}</h1> : <h2 className="text-4xl font-extrabold leading-tight sm:text-6xl">{s.title}</h2>}
              <p className="text-xl font-semibold sm:text-2xl">{s.line}</p>
              <p className="max-w-md text-brand-lilac/80">{s.text}</p>
              <div className="mt-2 flex flex-wrap gap-3">
                <Link href={s.href} className="btn btn-indigo inline-flex items-center gap-2 rounded-full bg-brand-red px-7 py-3.5 font-extrabold text-white hover:bg-brand-red-dark active:scale-95">
                  Shop now <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ARROW} /></svg>
                </Link>
                <Link href="/eligibility" className="rounded-full border-2 border-white/30 px-6 py-3 font-extrabold text-white hover:bg-white/10">Check if you qualify</Link>
              </div>
            </div>
          ))}
        </div>
        <div className="relative h-64 md:h-[26rem]">
          {SLIDES.map((s, k) => (
            <div key={s.file} aria-hidden={k !== i} className={`absolute inset-0 transition-all duration-700 motion-reduce:transition-none ${k === i ? "translate-x-0 opacity-100" : "translate-x-10 opacity-0"}`}>
              <div aria-hidden className="absolute inset-[12%] rounded-full bg-brand-teal-bright/30 blur-3xl" />
              <div className="float absolute inset-[4%]">
                <Image src={`/images/${s.file}`} alt={s.title} fill priority={k === 0} sizes="(min-width: 768px) 45vw, 100vw" className="object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-6 bottom-5 mx-auto flex max-w-7xl items-center justify-between sm:inset-x-12">
        <div className="flex items-center gap-2">
          {SLIDES.map((s, k) => (
            <button key={s.title} type="button" aria-label={`Show ${s.title}`} aria-current={k === i} onClick={() => { setPlaying(false); setI(k); }} className={`h-2 rounded-full transition-all ${k === i ? "w-9 bg-white" : "w-2 bg-white/40"}`} />
          ))}
        </div>
        <div className="flex gap-3">
          <button type="button" aria-label="Previous device" onClick={() => go(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur hover:bg-white/20">
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="rotate-180"><path d={ARROW} /></svg>
          </button>
          <button type="button" aria-label="Next device" onClick={() => go(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur hover:bg-white/20">
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ARROW} /></svg>
          </button>
        </div>
      </div>
    </section>
  );
}
