import { PasswordForm } from "@/components/portal/password-form";
import { portalCard } from "@/components/portal/ui";
import { ROLE_LABELS } from "@/domain/permissions";
import { requireStaff } from "@/server/auth/session";

export default async function PortalAccountPage() {
  const session = await requireStaff();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Your account</h1>
      <p className="mt-2 text-brand-body">
        {session.email} · {ROLE_LABELS[session.role]}
      </p>
      <section className={`${portalCard} mt-6`}>
        <h2 className="mb-3 text-lg font-extrabold">Change your password</h2>
        <PasswordForm />
      </section>
    </main>
  );
}
