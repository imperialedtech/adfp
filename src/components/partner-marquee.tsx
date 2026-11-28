import Image from "next/image";

const ITEMS = [
  { file: "IET.png", name: "Imperial EdTech", line: "Supplies and sets up your device.", w: 190, h: 32 },
  { file: "LOTUS.svg", name: "LOTUS Bank", line: "Finances it. You repay monthly.", w: 90, h: 36 },
  { file: "T2.svg", name: "T2 Mobile", line: "Puts a SIM and data in every device.", w: 56, h: 44 },
];

function Card({ item }: { item: (typeof ITEMS)[number] }) {
  return (
    <li
      tabIndex={0}
      className="group relative flex h-36 w-72 flex-none flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl border border-brand-line bg-white px-6 text-center outline-offset-4 transition duration-300 hover:-translate-y-1 hover:border-brand-indigo/30 hover:shadow-xl hover:shadow-brand-indigo/10 focus-visible:-translate-y-1"
    >
      <Image src={`/images/${item.file}`} alt={item.name} width={item.w} height={item.h} unoptimized loading="eager" className="h-9 w-auto max-w-[12rem] object-contain transition-transform duration-300 group-hover:-translate-y-1 group-focus-visible:-translate-y-1" />
      <span className="text-sm font-extrabold text-brand-ink">{item.name}</span>
      <span className="absolute inset-x-0 bottom-0 translate-y-full bg-brand-indigo px-4 py-2 text-sm font-bold text-white transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0 [@media(hover:none)]:translate-y-0">
        {item.line}
      </span>
    </li>
  );
}

/** A slow, endless row of the three partners. Hover or focus a card to see what that partner brings. */
export function PartnerMarquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="marquee overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] motion-reduce:overflow-x-auto motion-reduce:[mask-image:none]">
      <ul className="marquee-track flex w-max gap-5 pr-5">
        {row.map((item, i) => (
          <Card key={`a${i}`} item={item} />
        ))}
        {row.map((item, i) => (
          <li key={`b${i}`} aria-hidden className="contents">
            <ul className="contents">
              <Card item={item} />
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
