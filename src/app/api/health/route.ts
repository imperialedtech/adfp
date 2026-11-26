import { listDevices } from "@/server/services/catalogue";

/** Liveness plus a database read through the same path the site uses. */
export async function GET() {
  try {
    const devices = await listDevices();
    return Response.json({ ok: true, devices: devices.length });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
