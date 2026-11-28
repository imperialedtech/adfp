"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Image from "next/image";
import { changePriceAction, createDeviceAction, deleteDeviceAction, updateDeviceAction, uploadDevicePhotoAction } from "@/app/portal/actions";
import { portalButton, portalInput } from "@/components/portal/ui";
import {
  BADGE_COLORS,
  DEVICE_CATEGORIES,
  DEVICE_IMAGES,
  TINT_COLORS,
  CATEGORY_LABELS,
  formatSpecs,
  parseSpecs,
  type DeviceCategory,
  type StockStatus,
} from "@/domain/device";

export type DeviceDetails = {
  name: string;
  category: DeviceCategory;
  shortDescription: string;
  flag: string | null;
  flagColor: string | null;
  tintColor: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  specs: { label: string; value: string }[];
  goodFor: string[];
  retail: boolean;
  sortOrder: number;
};

type PriceLike = {
  priceNaira: number;
  wasPriceNaira: number | null;
  monthly24Naira: number;
  fixedMonthly: boolean;
  stock: StockStatus;
  availabilityNote: string | null;
} | null;

const num = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "0").replace(/[,\s₦]/g, "")) || 0);
const label = "flex flex-col gap-1 text-sm font-bold";

function readDetails(f: FormData): DeviceDetails {
  return {
    name: String(f.get("name") ?? ""),
    category: String(f.get("category")) as DeviceCategory,
    shortDescription: String(f.get("shortDescription") ?? ""),
    flag: String(f.get("flag") ?? "").trim() || null,
    flagColor: String(f.get("flagColor") ?? "") || null,
    tintColor: String(f.get("tintColor") ?? "") || null,
    imageKey: String(f.get("imageKey") ?? "") || null,
    imageUrl: String(f.get("imageUrl") ?? "") || null,
    specs: parseSpecs(String(f.get("specs") ?? "")),
    goodFor: String(f.get("goodFor") ?? "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    retail: f.get("retail") === "on",
    sortOrder: num(f.get("sortOrder")),
  };
}

/** Uploads as soon as a file is chosen; the address is saved with the form like any other field. */
function PhotoField({ initialUrl }: { initialUrl: string | null }) {
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    start(async () => {
      const body = new FormData();
      body.set("photo", file);
      try {
        const res = await uploadDevicePhotoAction(body);
        if (res.ok) setUrl(res.url);
        else setError(res.message);
      } catch {
        setError("The upload failed. Please try again.");
      }
    });
  }
  return (
    <div className={`${label} sm:col-span-2`}>
      Photo (JPEG, PNG or WebP, up to 2 MB. A clear cut-out on a transparent background looks best.)
      <input type="hidden" name="imageUrl" value={url ?? ""} />
      <div className="flex flex-wrap items-center gap-4">
        {url && (
          <div className="relative h-20 w-28 overflow-hidden rounded-xl bg-brand-soft">
            <Image src={url} alt="Uploaded device photo" fill sizes="112px" className="object-contain p-1" />
          </div>
        )}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} disabled={pending} className="text-sm font-normal" />
        {url && (
          <button type="button" onClick={() => setUrl(null)} className="text-sm font-extrabold text-brand-red">
            Remove photo
          </button>
        )}
        {pending && <span className="text-sm font-bold text-brand-muted">Uploading…</span>}
      </div>
      {error && (
        <span role="alert" className="text-xs font-bold text-brand-red">
          {error}
        </span>
      )}
    </div>
  );
}

function DetailsFields({ d }: { d?: DeviceDetails }) {
  return (
    <>
      <label className={label}>
        Name
        <input name="name" required maxLength={80} defaultValue={d?.name} className={portalInput} />
      </label>
      <label className={label}>
        Type
        <select name="category" defaultValue={d?.category ?? "laptop"} className={portalInput}>
          {DEVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>
      <label className={`${label} sm:col-span-2`}>
        Short description
        <input name="shortDescription" maxLength={200} defaultValue={d?.shortDescription} className={portalInput} />
      </label>
      <label className={label}>
        Badge text (optional, e.g. “New”)
        <input name="flag" maxLength={30} defaultValue={d?.flag ?? ""} className={portalInput} />
      </label>
      <label className={label}>
        Badge colour
        <select name="flagColor" defaultValue={d?.flagColor ?? "#22128C"} className={portalInput}>
          {BADGE_COLORS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <PhotoField initialUrl={d?.imageUrl ?? null} />
      <label className={label}>
        Built-in photo (used if you upload none)
        <select name="imageKey" defaultValue={d?.imageKey ?? ""} className={portalInput}>
          <option value="">No photo</option>
          {DEVICE_IMAGES.map((i) => (
            <option key={i.key} value={i.key}>
              {i.label}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Card background
        <select name="tintColor" defaultValue={d?.tintColor ?? "#EFEBFF"} className={portalInput}>
          {TINT_COLORS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className={`${label} sm:col-span-2`}>
        Good for (comma separated, e.g. Teaching, Studying)
        <input name="goodFor" defaultValue={d?.goodFor.join(", ")} className={portalInput} />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Specifications (one per line, “Label: value”)
        <textarea name="specs" rows={6} defaultValue={d ? formatSpecs(d.specs) : ""} className={portalInput} />
      </label>
      <label className={label}>
        Order on the website (small numbers first)
        <input name="sortOrder" inputMode="numeric" defaultValue={d?.sortOrder ?? 100} className={portalInput} />
      </label>
      <label className="flex items-end gap-2 pb-2 text-sm font-bold">
        <input name="retail" type="checkbox" defaultChecked={d?.retail ?? true} className="h-4 w-4" />
        Customers can apply for it (untick for “request a quote” devices)
      </label>
    </>
  );
}

function Message({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null;
  return (
    <p role={m.ok ? "status" : "alert"} className={`text-sm font-bold ${m.ok ? "text-brand-teal" : "text-brand-red"}`}>
      {m.text}
    </p>
  );
}

export function EditDeviceForm({ deviceId, details }: { deviceId: string; details: DeviceDetails }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    start(async () => {
      const res = await updateDeviceAction({ deviceId, details: readDetails(f) });
      if (res.ok) {
        setMessage({ ok: true, text: "Saved. The website shows the changes now." });
        router.refresh();
      } else setMessage({ ok: false, text: res.message ?? "Check the details and try again." });
    });
  }
  return (
    <form method="post" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <DetailsFields d={details} />
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={pending} className={portalButton}>
          {pending ? "Saving…" : "Save details"}
        </button>
        <Message m={message} />
      </div>
    </form>
  );
}

export function AddDeviceForm() {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const was = num(f.get("was"));
    start(async () => {
      const res = await createDeviceAction({
        details: readDetails(f),
        price: {
          priceNaira: num(f.get("price")),
          wasPriceNaira: was > 0 ? was : null,
          monthly24Naira: num(f.get("monthly24")),
          fixedMonthly: f.get("fixed") === "on",
          stock: String(f.get("stock")),
          availabilityNote: String(f.get("note") ?? "").trim() || null,
        },
      });
      if (res.ok) {
        setMessage({ ok: true, text: "Device added. It is on the website now." });
        form.reset();
        router.refresh();
      } else setMessage({ ok: false, text: res.message ?? "Check the details and try again." });
    });
  }
  return (
    <form method="post" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <DetailsFields />
      <b className="sm:col-span-2">Price and availability</b>
      <label className={label}>
        Cash price (₦)
        <input name="price" inputMode="numeric" defaultValue={0} className={portalInput} />
      </label>
      <label className={label}>
        Monthly over 24 months (₦)
        <input name="monthly24" inputMode="numeric" defaultValue={0} className={portalInput} />
      </label>
      <label className={label}>
        Was price (₦, optional)
        <input name="was" inputMode="numeric" className={portalInput} />
      </label>
      <label className={label}>
        Availability
        <select name="stock" defaultValue="in_stock" className={portalInput}>
          <option value="in_stock">In stock</option>
          <option value="out_of_stock">Out of stock</option>
          <option value="coming_soon">Coming soon</option>
        </select>
      </label>
      <label className={`${label} sm:col-span-2`}>
        Note shown to customers (optional)
        <input name="note" maxLength={120} className={portalInput} />
      </label>
      <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2">
        <input name="fixed" type="checkbox" className="h-4 w-4" />
        Fixed monthly plan (same amount for any period)
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={pending} className={portalButton}>
          {pending ? "Adding…" : "Add device"}
        </button>
        <Message m={message} />
      </div>
    </form>
  );
}

export function DeleteDeviceButton({ deviceId, name }: { deviceId: string; name: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex flex-col items-end">
      <button
        disabled={pending}
        onClick={() => {
          if (!window.confirm(`Delete “${name}” permanently? This can't be undone. To just take it off the website, use Hide instead.`)) return;
          start(async () => {
            setError("");
            const res = await deleteDeviceAction({ deviceId });
            if (res.ok) router.refresh();
            else setError(res.message ?? "That did not work.");
          });
        }}
        className="font-extrabold text-brand-red disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && (
        <span role="alert" className="max-w-64 text-right text-xs font-bold text-brand-red">
          {error}
        </span>
      )}
    </span>
  );
}

/** Switches availability in one click. It saves a new price row with the same figures, so history is kept. */
export function AvailabilitySelect({ deviceId, price }: { deviceId: string; price: NonNullable<PriceLike> }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm font-bold">
      Availability
      <select
        disabled={pending}
        value={price.stock}
        onChange={(e) =>
          start(async () => {
            setError("");
            const res = await changePriceAction({ deviceId, ...price, stock: e.target.value });
            if (res.ok) router.refresh();
            else setError(res.message ?? "Could not change availability.");
          })
        }
        className="rounded-xl border-2 border-brand-line px-2 py-1 font-normal"
      >
        <option value="in_stock">In stock</option>
        <option value="out_of_stock">Out of stock</option>
        <option value="coming_soon">Coming soon</option>
      </select>
      {error && (
        <span role="alert" className="text-xs font-bold text-brand-red">
          {error}
        </span>
      )}
    </label>
  );
}
