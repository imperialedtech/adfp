import { describe, expect, it } from "vitest";
import { evaluate, isComplete, repaymentRoute, type Answers } from "./eligibility";

const base: Answers = { earn: "salary", work: "school", pay: "payroll", state: "Lagos" };

describe("eligibility", () => {
  it("requires every question to hold a listed option", () => {
    expect(isComplete(base)).toBe(true);
    expect(isComplete({ ...base, state: "Atlantis" })).toBe(false);
    expect(isComplete({ earn: "salary" })).toBe(false);
  });

  it("sends people outside launch states to the waitlist", () => {
    expect(evaluate(base)).toBe("eligible");
    expect(evaluate({ ...base, state: "Other" })).toBe("waitlist");
  });

  it("offers salary deduction to salaried people or those who choose payroll", () => {
    expect(repaymentRoute({ earn: "salary", pay: "debit" })).toBe("salary_deduction");
    expect(repaymentRoute({ earn: "business", pay: "payroll" })).toBe("salary_deduction");
    expect(repaymentRoute({ earn: "business", pay: "debit" })).toBe("direct_debit");
    expect(repaymentRoute({ earn: "freelance", pay: "unsure" })).toBe("direct_debit");
  });
});
