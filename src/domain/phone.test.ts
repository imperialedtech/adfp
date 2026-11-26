import { describe, expect, it } from "vitest";
import { formatPhone, normalisePhone } from "./phone";

describe("phone numbers", () => {
  it("accepts common Nigerian formats and returns one canonical form", () => {
    expect(normalisePhone("0803 118 2290")).toBe("+2348031182290");
    expect(normalisePhone("2348031182290")).toBe("+2348031182290");
    expect(normalisePhone("+234-803-118-2290")).toBe("+2348031182290");
  });

  it("rejects numbers that are not Nigerian mobiles", () => {
    expect(normalisePhone("12345")).toBeNull();
    expect(normalisePhone("0603 118 2290")).toBeNull();
    expect(normalisePhone("+14155550123")).toBeNull();
    expect(normalisePhone("")).toBeNull();
  });

  it("formats for display", () => {
    expect(formatPhone("+2348031182290")).toBe("0803 118 2290");
  });
});
