import { describe, expect, it } from "vitest";
import { checkPriceChange } from "./device";

describe("checkPriceChange", () => {
  it("accepts a normal price and an unpriced device", () => {
    expect(checkPriceChange({ priceNaira: 340000, monthly24Naira: 16981, fixedMonthly: false })).toBeNull();
    expect(checkPriceChange({ priceNaira: 0, monthly24Naira: 0, fixedMonthly: false })).toBeNull();
  });

  it("needs both figures when pricing a device", () => {
    expect(checkPriceChange({ priceNaira: 340000, monthly24Naira: 0, fixedMonthly: false })).not.toBeNull();
    expect(checkPriceChange({ priceNaira: 0, monthly24Naira: 5000, fixedMonthly: false })).not.toBeNull();
  });

  it("refuses monthly amounts that repay less than the price", () => {
    expect(checkPriceChange({ priceNaira: 340000, monthly24Naira: 10000, fixedMonthly: false })).toMatch(/less than the price/);
  });

  it("needs a monthly amount for fixed plans", () => {
    expect(checkPriceChange({ priceNaira: 0, monthly24Naira: 6000, fixedMonthly: true })).toBeNull();
    expect(checkPriceChange({ priceNaira: 0, monthly24Naira: 0, fixedMonthly: true })).not.toBeNull();
  });
});
