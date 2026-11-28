"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page fails while rendering. The details stay in the server log, never on screen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex flex-1 items-center bg-brand-soft px-5 py-16">
      <div className="mx-auto max-w-lg text-center">
        <h1 className="text-3xl font-extrabold text-brand-indigo">Something went wrong</h1>
        <p className="mt-3 text-brand-body">Please try again. If it keeps happening, contact us.</p>
        {error.digest && <p className="mt-2 text-xs text-brand-muted">Reference: {error.digest}</p>}
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={reset} className="rounded-full bg-brand-red px-6 py-3 font-extrabold text-white">
            Try again
          </button>
          <Link href="/" className="rounded-full border-2 border-brand-line bg-white px-6 py-3 font-extrabold text-brand-indigo">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
