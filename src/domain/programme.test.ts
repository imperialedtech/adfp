import { describe, expect, it } from "vitest";
import { makeReference, orgCodeFromName } from "./programme";

describe("makeReference", () => {
  it("builds PREFIX-CODE from the allowed alphabet", () => {
    let n = 0;
    const ref = makeReference("ORG", 5, () => n++);
    expect(ref).toBe("ORG-ABCDE");
    expect(makeReference("CH", 5, () => 31)).toBe("CH-99999");
  });
});

describe("orgCodeFromName", () => {
  it("uses the first word of the name, in capitals", () => {
    expect(orgCodeFromName("Brightfield Academy, Ikeja")).toBe("BRIGHTFIELD");
    expect(orgCodeFromName("Lagos Traders Association")).toBe("LAGOS");
  });

  it("strips accents and symbols, limits length, and never returns empty", () => {
    expect(orgCodeFromName("Écolé Supérieure")).toBe("ECOLE");
    expect(orgCodeFromName("Internationalisation Ltd")).toBe("INTERNATIONA");
    expect(orgCodeFromName("***")).toBe("ORG");
  });
});
