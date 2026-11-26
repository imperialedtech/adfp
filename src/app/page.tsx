import Link from "next/link";

// Interim home page. The full home page is built in Phase 1 from the design canvas.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-5 bg-brand-soft px-6 py-20 text-center">
      <span className="rounded-full bg-brand-teal-tint px-3 py-1 text-xs font-extrabold text-brand-teal">
        Work in progress
      </span>
      <h1 className="text-4xl font-extrabold tracking-tight text-brand-indigo">A quality device, paid monthly.</h1>
      <p className="max-w-xl text-lg text-brand-body">
        Affordable Devices Financing Program. A smartphone, tablet or laptop with a T2 SIM and data already
        inside, from Imperial EdTech, LOTUS Bank and T2 Mobile.
      </p>
      <Link
        href="/devices"
        className="rounded-full bg-brand-red px-6 py-3 font-extrabold text-white hover:bg-brand-red-dark"
      >
        See devices
      </Link>
    </main>
  );
}
