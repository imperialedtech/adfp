"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changePriceAction } from "@/app/portal/actions";
import { portalButton, portalInput } from "@/components/portal/ui";

type Price = {
  priceNaira: number;
  wasPriceNaira: number | null;
  monthly24Naira: number;
  fixedMonthly: boolean;
  stock: "in_stock" | "out_of_stock" | "coming_soon";
  availabilityNote: string | null;
} | null;

const num = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "0").replace(/[,\s₦]/g, "")) || 0);

export function PriceForm({ deviceId, price }: { deviceId: string; price: Price }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const was = num(f.get("was"));
    start(async () => {
      const res = await changePriceAction({
        deviceId,
        priceNaira: num(f.get("price")),
        wasPriceNaira: was > 0 ? was : null,
        monthly24Naira: num(f.get("monthly24")),
        fixedMonthly: f.get("fixed") === "on",
        stock: String(f.get("stock")),
        availabilityNote: String(f.get("note") ?? "").trim() || null,
      });
      if (res.ok) {
        setMessage({ ok: true, text: "Saved. The public site shows the new price now." });
        router.refresh();
      } else setMessage({ ok: false, text: res.message ?? "Check the figures and try again." });
    });
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
      <label className="flex flex-col gap-1 text-sm font-bold">
        Cash price (₦)
        <input name="price" inputMode="numeric" defaultValue={price?.priceNaira ?? 0} className={portalInput} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Was price (₦, optional)
        <input name="was" inputMode="numeric" defaultValue={price?.wasPriceNaira ?? ""} className={portalInput} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Monthly over 24 months (₦)
        <input name="monthly24" inputMode="numeric" defaultValue={price?.monthly24Naira ?? 0} className={portalInput} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Stock
        <select name="stock" defaultValue={price?.stock ?? "coming_soon"} className={portalInput}>
          <option value="in_stock">In stock</option>
          <option value="out_of_stock">Out of stock</option>
          <option value="coming_soon">Coming soon</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Note shown to customers
        <input name="note" defaultValue={price?.availabilityNote ?? ""} maxLength={120} className={portalInput} />
      </label>
      <label className="flex items-end gap-2 pb-2 text-sm font-bold">
        <input name="fixed" type="checkbox" defaultChecked={price?.fixedMonthly ?? false} className="h-4 w-4" />
        Fixed monthly plan (same amount for any period)
      </label>
      <div className="flex items-center gap-4 sm:col-span-3">
        <button disabled={pending} className={portalButton}>
          {pending ? "Saving…" : "Save price"}
        </button>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={`text-sm font-bold ${message.ok ? "text-brand-teal" : "text-brand-red"}`}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
