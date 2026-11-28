"use client";

/** Last-resort page if even the layout fails. Plain styles only: nothing here may depend on the app. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1.5rem", color: "#16112e" }}>
        <h1 style={{ color: "#22128c" }}>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button onClick={reset} style={{ marginTop: "1rem", padding: "0.75rem 1.5rem", borderRadius: 999, border: 0, background: "#c8102e", color: "#fff", fontWeight: 800 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
