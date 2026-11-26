"use client";

import { useEffect } from "react";
import { resetApply } from "@/lib/apply-store";

/** Once an application is saved, drop the in-progress copy held in this browser. */
export function ClearApplication() {
  useEffect(() => {
    resetApply();
  }, []);
  return null;
}
