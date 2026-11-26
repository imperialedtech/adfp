import { describe, expect, it } from "vitest";
import {
  canAddNotes,
  canManageProgramme,
  canManageTeam,
  canReadChampionsAndInbox,
  canReadOrganisations,
  canViewFullDetail,
  canViewRepayments,
} from "./permissions";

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

  it("limits programme administration to IET and reading to the right roles", () => {
    expect(canManageProgramme("iet_admin")).toBe(true);
    expect(canManageProgramme("partnerships")).toBe(false);
    expect(canReadOrganisations("lotus_officer")).toBe(true);
    expect(canReadOrganisations("t2_desk")).toBe(false);
    expect(canReadChampionsAndInbox("partnerships")).toBe(true);
    expect(canReadChampionsAndInbox("lotus_officer")).toBe(false);
    expect(canViewRepayments("lotus_officer")).toBe(true);
    expect(canViewRepayments("t2_desk")).toBe(false);
  });

  it("lets only full-detail roles add notes", () => {
    expect(canAddNotes("lotus_officer")).toBe(true);
    expect(canAddNotes("t2_desk")).toBe(false);
  });
});
