import { describe, expect, it } from "vitest";
import { formatNaira, isPriced, monthlyAmount, totalRepayable } from "./pricing";

const aelia = { price: 340_000, monthly24: 16_981 };
const phone = { price: 0, monthly24: 6_000, fixedMonthly: true };
const unpriced = { price: 0, monthly24: 0 };

describe("monthlyAmount", () => {
  it("returns the published 24-month figure for 24 months", () => {
    expect(Math.round(monthlyAmount(aelia, 24))).toBe(16_981);
  });

  it("matches the design's example amounts for 12 and 18 months", () => {
    expect(Math.round(monthlyAmount(aelia, 12))).toBe(31_148);
    expect(Math.round(monthlyAmount(aelia, 18))).toBe(21_703);
  });

  it("gives longer periods a smaller payment but a larger total", () => {
    expect(monthlyAmount(aelia, 24)).toBeLessThan(monthlyAmount(aelia, 12));
    expect(totalRepayable(aelia, 24)).toBeGreaterThan(totalRepayable(aelia, 12));
  });

  it("uses the fixed monthly plan whatever the period", () => {
    expect(monthlyAmount(phone, 12)).toBe(6_000);
    expect(monthlyAmount(phone, 24)).toBe(6_000);
  });

  it("refuses to price a device without a price", () => {
    expect(isPriced(unpriced)).toBe(false);
    expect(() => monthlyAmount(unpriced, 24)).toThrow();
  });

  it("rejects an invalid period", () => {
    expect(() => monthlyAmount(aelia, 0)).toThrow();
    expect(() => monthlyAmount(aelia, 1.5)).toThrow();
  });
});

describe("formatNaira", () => {
  it("adds the naira sign and thousands separators", () => {
    expect(formatNaira(16_981)).toBe("₦16,981");
    expect(formatNaira(340_000)).toBe("₦340,000");
    expect(formatNaira(950)).toBe("₦950");
  });
});
