import { redirect } from "next/navigation";
import { EnrolPanel } from "@/components/portal/auth-forms";
import { getAuthState } from "@/server/auth/session";

export default async function PortalEnrolPage() {
  const auth = await getAuthState();
  if (auth.state === "ready") redirect("/portal");
  if (auth.state === "needs_mfa_verify") redirect("/portal/mfa");
  if (auth.state !== "needs_mfa_enrol") redirect("/portal/login");

  return (
    <main className="flex-1 bg-brand-soft px-5 py-12">
      <div className="mx-auto max-w-6xl">
        <EnrolPanel />
      </div>
    </main>
  );
}
