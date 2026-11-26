"use client";

import { useSyncExternalStore } from "react";
import type { Answers } from "@/domain/eligibility";

/**
 * In-progress eligibility answers and application, kept in this browser only (localStorage).
 * Nothing is sent to the server until the final submit. No ID, BVN or bank details are ever held.
 */
export type DeliveryChoice = "home" | "t2" | "lotus";

export type ApplyState = {
  answers: Partial<Answers>;
  question: number;
  bag: string[];
  months: 12 | 18 | 24;
  delivery: DeliveryChoice;
  locationId: string;
  details: {
    earning: "salary" | "business";
    fullName: string;
    email: string;
    state: string;
    address: string;
    employerId: string;
    employerName: string;
    /** True when the employer is not on ADFP's registered list and the name is typed in. */
    employerUnlisted: boolean;
    jobTitle: string;
    businessName: string;
    cac: string;
  };
  phone: string;
  /** Canonical phone that was verified, and the signed proof from the server. */
  verifiedPhone: string;
  phoneToken: string;
  repayment: { staffId: string; payday: string };
  /** Optional organisation or Champion code. */
  referralCode: string;
  consent: { share: boolean; terms: boolean };
};

export const INITIAL_STATE: ApplyState = {
  answers: {},
  question: 0,
  bag: [],
  months: 24,
  delivery: "home",
  locationId: "",
  details: {
    earning: "salary",
    fullName: "",
    email: "",
    state: "",
    address: "",
    employerId: "",
    employerName: "",
    employerUnlisted: false,
    jobTitle: "",
    businessName: "",
    cac: "",
  },
  phone: "",
  verifiedPhone: "",
  phoneToken: "",
  repayment: { staffId: "", payday: "" },
  referralCode: "",
  consent: { share: false, terms: false },
};

const KEY = "adfp-application-v1";
const listeners = new Set<() => void>();
let cache: ApplyState | null = null;

function read(): ApplyState {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as Partial<ApplyState>) : {};
    cache = { ...INITIAL_STATE, ...saved, details: { ...INITIAL_STATE.details, ...saved.details } };
  } catch {
    cache = INITIAL_STATE;
  }
  return cache;
}

function write(next: ApplyState) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the flow still works for this page view.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateApply(patch: Partial<ApplyState> | ((s: ApplyState) => Partial<ApplyState>)) {
  const current = read();
  write({ ...current, ...(typeof patch === "function" ? patch(current) : patch) });
}

export function resetApply() {
  write(INITIAL_STATE);
}

export function useApply(): ApplyState {
  return useSyncExternalStore(subscribe, read, () => INITIAL_STATE);
}

export function toggleDevice(id: string) {
  updateApply((s) => ({ bag: s.bag.includes(id) ? s.bag.filter((x) => x !== id) : [...s.bag, id] }));
}
