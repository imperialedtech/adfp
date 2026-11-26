import type { ApplicationStatus } from "./status";
import { STATUSES } from "./status";

/** The few fields a report needs. Built from whatever rows the signed-in role is allowed to see. */
export type ReportRow = { status: ApplicationStatus; createdAt: string; state: string; devices: string };

export type Report = {
  total: number;
  byStatus: { status: ApplicationStatus; count: number }[];
  byState: { label: string; count: number }[];
  byDevice: { label: string; count: number }[];
  /** Applications received per day, oldest first, for the last `days` days ending at `today`. */
  perDay: { date: string; count: number }[];
  /** Share of decided applications that were approved or beyond (not declined). null until any decision. */
  approvalRate: number | null;
};

const ranked = (m: Map<string, number>) =>
  [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

/** `today` is an ISO date (yyyy-mm-dd) in Nigerian time; passed in so the function stays pure. */
export function buildReport(rows: ReportRow[], today: string, days = 14): Report {
  const byState = new Map<string, number>();
  const byDevice = new Map<string, number>();
  const perDay = new Map<string, number>();

  const start = new Date(today + "T00:00:00Z");
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  dates.forEach((d) => perDay.set(d, 0));

  for (const r of rows) {
    byState.set(r.state || "Unknown", (byState.get(r.state || "Unknown") ?? 0) + 1);
    for (const name of r.devices.split(", ").filter(Boolean)) byDevice.set(name, (byDevice.get(name) ?? 0) + 1);
    // Received dates are shown in Nigerian time (UTC+1), so shift before taking the date.
    const day = new Date(new Date(r.createdAt).getTime() + 3600_000).toISOString().slice(0, 10);
    if (perDay.has(day)) perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }

  const count = (s: ApplicationStatus) => rows.filter((r) => r.status === s).length;
  const declined = count("declined");
  const decided = rows.filter((r) => r.status !== "with_lotus").length;

  return {
    total: rows.length,
    byStatus: STATUSES.map((status) => ({ status, count: count(status) })),
    byState: ranked(byState),
    byDevice: ranked(byDevice),
    perDay: dates.map((date) => ({ date, count: perDay.get(date) ?? 0 })),
    approvalRate: decided === 0 ? null : (decided - declined) / decided,
  };
}
