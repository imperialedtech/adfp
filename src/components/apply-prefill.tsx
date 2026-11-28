"use client";

import { useEffect } from "react";
import { updateApply } from "@/lib/apply-store";

/** Fills the name and email on the details step for a signed-in customer. Never overwrites what is already typed. */
export function ApplyPrefill({ fullName, email }: { fullName: string; email: string }) {
  useEffect(() => {
    updateApply((cur) => ({
      details: {
        ...cur.details,
        fullName: cur.details.fullName || fullName,
        email: cur.details.email || email,
      },
    }));
  }, [fullName, email]);
  return null;
}
