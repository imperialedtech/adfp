import { describe, expect, it } from "vitest";
import { advance, canAdvance, canDecline, decline, nextStep, TransitionError, type ApplicationStatus } from "./status";

describe("status workflow", () => {
  it("walks the full happy path with the right owner at each step", () => {
    let status: ApplicationStatus = "with_lotus";
    status = advance(status, "lotus_officer");
    expect(status).toBe("approved");
    status = advance(status, "iet_admin");
    expect(status).toBe("device_setup");
    status = advance(status, "t2_desk");
    expect(status).toBe("sim_active");
    status = advance(status, "iet_admin");
    expect(status).toBe("out_for_delivery");
    status = advance(status, "iet_admin");
    expect(status).toBe("delivered");
    expect(nextStep(status)).toBeNull();
  });

  it("refuses a role that does not own the step", () => {
    expect(() => advance("with_lotus", "iet_admin")).toThrow(TransitionError);
    expect(() => advance("device_setup", "lotus_officer")).toThrow(TransitionError);
    expect(canAdvance("device_setup", "t2_desk")).toBe(true);
    expect(canAdvance("device_setup", "partnerships")).toBe(false);
  });

  it("lets only LOTUS decline, and only at the credit decision", () => {
    expect(canDecline("with_lotus", "lotus_officer")).toBe(true);
    expect(decline("with_lotus", "lotus_officer")).toBe("declined");
    expect(canDecline("with_lotus", "iet_admin")).toBe(false);
    expect(canDecline("approved", "lotus_officer")).toBe(false);
    expect(() => decline("approved", "lotus_officer")).toThrow(TransitionError);
  });

  it("allows no further step after delivery or a decline", () => {
    expect(() => advance("delivered", "iet_admin")).toThrow(TransitionError);
    expect(() => advance("declined", "lotus_officer")).toThrow(TransitionError);
  });
});
