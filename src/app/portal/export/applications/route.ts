import { requireStaff } from "@/server/auth/session";
import { exportApplicationsCsv } from "@/server/services/portal-programme";

/** CSV of the applications the signed-in role may see. requireStaff() redirects anyone not fully signed in. */
export async function GET() {
  const session = await requireStaff();
  const csv = await exportApplicationsCsv(session);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="adfp-applications-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
