import { redirect } from "next/navigation";
import { MfaCodeForm } from "@/components/portal/auth-forms";
import { getAuthState } from "@/server/auth/session";

export default async function PortalMfaPage() {
  const auth = await getAuthState();
  if (auth.state === "ready") redirect("/portal");
  if (auth.state === "needs_mfa_enrol") redirect("/portal/mfa/enrol");
  if (auth.state !== "needs_mfa_verify") redirect("/portal/login");

  return (
    <main className="flex-1 bg-brand-soft px-5 py-12">
      <div className="mx-auto max-w-6xl">
        <MfaCodeForm />
      </div>
    </main>
  );
}
