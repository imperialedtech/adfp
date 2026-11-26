import { describe, expect, it } from "vitest";
import { buildReport, type ReportRow } from "./reports";

const row = (over: Partial<ReportRow> = {}): ReportRow => ({
  status: "with_lotus",
  createdAt: "2026-11-26T10:00:00Z",
  state: "Lagos",
  devices: "Rev Aelia 14″",
  ...over,
});

describe("buildReport", () => {
  it("counts by status, state and device", () => {
    const r = buildReport(
      [row(), row({ status: "approved", state: "Oyo" }), row({ devices: "Rev Aelia 14″, Rev Orion 12″" })],
      "2026-11-26",
    );
    expect(r.total).toBe(3);
    expect(r.byStatus.find((s) => s.status === "with_lotus")?.count).toBe(2);
    expect(r.byState).toEqual([
      { label: "Lagos", count: 2 },
      { label: "Oyo", count: 1 },
    ]);
    expect(r.byDevice[0]).toEqual({ label: "Rev Aelia 14″", count: 3 });
    expect(r.byDevice).toContainEqual({ label: "Rev Orion 12″", count: 1 });
  });

  it("buckets applications by Nigerian-time day over a fixed window", () => {
    const r = buildReport(
      [row({ createdAt: "2026-11-25T23:30:00Z" }), row({ createdAt: "2026-11-26T08:00:00Z" }), row({ createdAt: "2026-10-01T08:00:00Z" })],
      "2026-11-26",
      3,
    );
    expect(r.perDay).toEqual([
      { date: "2026-11-24", count: 0 },
      { date: "2026-11-25", count: 0 },
      { date: "2026-11-26", count: 2 }, // 23:30 UTC on the 25th is 00:30 on the 26th in Nigeria
    ]);
  });

  it("computes the approval rate from decided applications only", () => {
    expect(buildReport([row()], "2026-11-26").approvalRate).toBeNull();
    const r = buildReport([row({ status: "approved" }), row({ status: "delivered" }), row({ status: "declined" }), row()], "2026-11-26");
    expect(r.approvalRate).toBeCloseTo(2 / 3);
  });
});
