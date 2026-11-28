import { describe, expect, it } from "vitest";
import { canApplyFor, quote, QuoteError } from "./application";
import type { Device } from "./device";

const device = (over: Partial<Device["price"]> = {}, id = "aelia"): Device => ({
  id,
  category: "laptop",
  categoryLabel: "Laptop",
  name: id,
  shortDescription: "",
  flag: null,
  flagColor: null,
  tintColor: null,
  imageKey: null,
  imageUrl: null,
  specs: [],
  goodFor: [],
  retail: true,
  price: {
    priceNaira: 340000,
    wasPriceNaira: null,
    monthly24Naira: 16981,
    fixedMonthly: false,
    stock: "in_stock",
    availabilityNote: null,
    ...over,
  },
});

describe("quote", () => {
  it("prices one device and totals what is repaid", () => {
    const q = quote([device()], 24);
    expect(q.monthlyTotal).toBe(16981);
    expect(q.repayableTotal).toBe(16981 * 24);
    expect(q.cashTotal).toBe(340000);
  });

  it("adds several devices together", () => {
    const q = quote([device(), device({ priceNaira: 290000, monthly24Naira: 14858 }, "orion")], 24);
    expect(q.monthlyTotal).toBe(16981 + 14858);
    expect(q.lines.map((l) => l.deviceId)).toEqual(["aelia", "orion"]);
  });

  it("uses a fixed monthly plan whatever the period", () => {
    const fixed = device({ priceNaira: 0, monthly24Naira: 6000, fixedMonthly: true }, "h6033e");
    expect(quote([fixed], 12).monthlyTotal).toBe(6000);
  });

  it("refuses empty bags, unpriced devices and unoffered periods", () => {
    expect(() => quote([], 24)).toThrow(QuoteError);
    expect(() => quote([device({ priceNaira: 0, monthly24Naira: 0 })], 24)).toThrow(QuoteError);
    expect(() => quote([device()], 6)).toThrow(QuoteError);
  });
});

describe("canApplyFor", () => {
  it("needs a price and retail availability", () => {
    expect(canApplyFor(device())).toBe(true);
    expect(canApplyFor(device({ priceNaira: 0, monthly24Naira: 0 }))).toBe(false);
    expect(canApplyFor({ ...device(), retail: false })).toBe(false);
    expect(canApplyFor(device({ stock: "out_of_stock" }))).toBe(false);
    expect(canApplyFor(device({ stock: "coming_soon" }))).toBe(false);
  });
});

import { applicationRoute } from "./application";

describe("applicationRoute", () => {
  it("uses salary deduction only for salaried people at a registered employer", () => {
    expect(applicationRoute("salary", true)).toBe("salary_deduction");
    expect(applicationRoute("salary", false)).toBe("direct_debit");
    expect(applicationRoute("business", true)).toBe("direct_debit");
  });
});
