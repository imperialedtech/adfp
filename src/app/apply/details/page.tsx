import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplyPrefill } from "@/components/apply-prefill";
import { ApplyFlow } from "@/components/apply-flow";
import { canApplyFor } from "@/domain/application";
import { listDevices } from "@/server/services/catalogue";
import { listCollectionPoints, listEmployers } from "@/server/services/programme";
import { signedInProfile } from "@/server/services/tracking";

export const metadata: Metadata = { title: "Apply | ADFP", robots: { index: false } };

export default async function ApplyStepPage() {
  const [devices, employers, points] = await Promise.all([listDevices(), listEmployers(), listCollectionPoints()]);
  return (
    <main className="flex-1">
      <Suspense fallback={null}>
        <Prefill />
      </Suspense>
      <ApplyFlow step="details" devices={devices.filter(canApplyFor)} employers={employers} points={points} />
    </main>
  );
}

// Per-visitor, so it sits in its own Suspense boundary and the rest of the page stays cacheable.
async function Prefill() {
  const profile = await signedInProfile();
  return profile ? <ApplyPrefill fullName={profile.fullName} email={profile.email} /> : null;
}
