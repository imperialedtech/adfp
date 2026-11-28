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

describe("device admin helpers", () => {
  it("parses spec lines and ignores bad ones", async () => {
    const { parseSpecs, formatSpecs } = await import("./device");
    const specs = parseSpecs("Screen: 14 inch\nno colon here\n: empty label\nStorage:  128GB: eMMC \n");
    expect(specs).toEqual([
      { label: "Screen", value: "14 inch" },
      { label: "Storage", value: "128GB: eMMC" },
    ]);
    expect(parseSpecs(formatSpecs(specs))).toEqual(specs);
  });

  it("makes URL-safe ids that match the database rule", async () => {
    const { newDeviceId } = await import("./device");
    for (const name of ["Rev Aelia 14″", "  ", "Ünï-code  PC!!"]) {
      expect(newDeviceId(name)).toMatch(/^[a-z0-9-]+$/);
    }
    expect(newDeviceId("Rev Aelia 14″", () => 0)).toBe("rev-aelia-14-aaaa");
  });
});
