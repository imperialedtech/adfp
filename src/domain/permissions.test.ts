import { describe, expect, it } from "vitest";
import { canAddNotes, canManageTeam, canViewFullDetail } from "./permissions";

describe("permissions", () => {
  it("gives full customer detail only to IET and LOTUS", () => {
    expect(canViewFullDetail("iet_admin")).toBe(true);
    expect(canViewFullDetail("lotus_officer")).toBe(true);
    expect(canViewFullDetail("t2_desk")).toBe(false);
    expect(canViewFullDetail("partnerships")).toBe(false);
  });

  it("lets only IET manage the team", () => {
    expect(canManageTeam("iet_admin")).toBe(true);
    expect(canManageTeam("lotus_officer")).toBe(false);
  });

  it("lets only full-detail roles add notes", () => {
    expect(canAddNotes("lotus_officer")).toBe(true);
    expect(canAddNotes("t2_desk")).toBe(false);
  });
});
