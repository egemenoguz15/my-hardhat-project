import { parseEther } from "ethers";
import { describe, expect, it } from "vitest";
import { explainError, formatCountdown, parseAmount } from "./sale.js";

describe("parseAmount", () => {
  it("reads decimals with a point or a comma", () => {
    expect(parseAmount(" 1.5 ")).toBe(parseEther("1.5"));
    expect(parseAmount("0,25")).toBe(parseEther("0.25"));
  });
  it.each(["", "0", "-1", "abc", "1.2.3", "0.0000000000000000001"])("rejects %j", (text) => {
    expect(parseAmount(text)).toBeNull();
  });
});

describe("formatCountdown", () => {
  it.each([
    [0, "0 s"], [-5000, "0 s"], [59_999, "59 s"], [61_000, "1 min 1 s"],
    [3_600_000, "1 h 0 min"], [7 * 86_400_000 - 1000, "6 d 23 h"],
  ])("%i ms is %s", (ms, text) => expect(formatCountdown(ms)).toBe(text));
});

describe("explainError", () => {
  it("names the cause when it is known", () => {
    expect(explainError({ code: "ACTION_REJECTED" })).toMatch(/cancelled/);
    expect(explainError({ revert: { name: "SaleEnded" } })).toMatch(/ended/);
  });
  it("falls back to a plain message", () => {
    expect(explainError(new Error("0x1234"))).toMatch(/did not go through/);
  });
});
