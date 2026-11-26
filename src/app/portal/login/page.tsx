import { redirect } from "next/navigation";
import { LoginForm } from "@/components/portal/auth-forms";
import { getAuthState } from "@/server/auth/session";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function PortalLoginPage({ searchParams }: Props) {
  const auth = await getAuthState();
  if (auth.state === "ready") redirect("/portal");
  if (auth.state === "needs_mfa_verify") redirect("/portal/mfa");
  if (auth.state === "needs_mfa_enrol") redirect("/portal/mfa/enrol");
  const { error } = await searchParams;

  return (
    <main className="flex-1 bg-brand-soft px-5 py-12">
      <div className="mx-auto max-w-6xl">
        <LoginForm notice={error === "not_staff" ? "This account does not have portal access." : undefined} />
      </div>
    </main>
  );
}
