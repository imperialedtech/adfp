import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Eligibility check | ADFP" };

export default function EligibilityPage() {
  return (
    <ComingSoon
      kicker="Eligibility check"
      title="See if you qualify"
      intro="Four quick questions about how you earn and where you work. Coming in the next release."
    />
  );
}
