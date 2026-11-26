import type { Metadata } from "next";
import { ApplyFlow } from "@/components/apply-flow";
import { canApplyFor } from "@/domain/application";
import { listDevices } from "@/server/services/catalogue";
import { listCollectionPoints, listEmployers } from "@/server/services/programme";

export const metadata: Metadata = { title: "Apply | ADFP", robots: { index: false } };

export default async function ApplyStepPage() {
  const [devices, employers, points] = await Promise.all([listDevices(), listEmployers(), listCollectionPoints()]);
  return (
    <main className="flex-1">
      <ApplyFlow step="repayment" devices={devices.filter(canApplyFor)} employers={employers} points={points} />
    </main>
  );
}
