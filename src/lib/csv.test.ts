import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("writes headers and rows with CRLF line endings", () => {
    expect(toCsv(["a", "b"], [[1, "x"]])).toBe("a,b\r\n1,x\r\n");
  });

  it("quotes commas, quotes and newlines", () => {
    expect(toCsv(["n"], [['He said "hi", ok'], ["two\nlines"]])).toBe('n\r\n"He said ""hi"", ok"\r\n"two\nlines"\r\n');
  });

  it("neutralises spreadsheet formulas", () => {
    expect(toCsv(["n"], [["=1+1"], ["+SUM(A1)"], ["-5 x"], ["@cmd"]])).toBe("n\r\n'=1+1\r\n'+SUM(A1)\r\n'-5 x\r\n'@cmd\r\n");
  });

  it("writes empty cells for null and undefined", () => {
    expect(toCsv(["a", "b"], [[null, undefined]])).toBe("a,b\r\n,\r\n");
  });
});
