import { describe, expect, it } from "vitest";
import { renderMath, splitMath, withoutMathSigns } from "../../lib/math";
import { formulaToTex } from "../../plugins/interactives/formula";

describe("math in text", () => {
  const math = (text: string) =>
    splitMath(text)
      .filter((part) => part.math)
      .map((part) => part.text);

  it("finds math but leaves money alone", () => {
    expect(math("a period $T$ and $L/g$.")).toEqual(["T", "L/g"]);
    expect(math("It costs $5 or $10.")).toEqual([]);
    expect(math("between $5 and 10$ of them")).toEqual(["5 and 10"]);
    expect(math("US$ 5 and $ 6")).toEqual([]);
    expect(math("\\$x\\$")).toEqual([]);
    expect(withoutMathSigns("Why $T$ changes, \\$5")).toBe("Why T changes, $5");
  });

  it("draws math and chemistry, and refuses mistakes and links", () => {
    expect(renderMath("\\ce{H2O}")).toContain("<math");
    // What the editor makes of x^2 and 1/2 while typing.
    expect(renderMath("x² + ½")).toContain("<mfrac>");
    expect(renderMath("\\frac{1}{2")).toBeNull();
    expect(renderMath("\\href{javascript:alert(1)}{x}") ?? "").not.toContain("href=");
    expect(renderMath("<script>") ?? "").not.toContain("<script>");
  });
});

describe("a graph's formula as TeX", () => {
  it.each([
    ["a sin(b x)", "a \\sin\\left(b x\\right)"],
    ["a * x / (b + 1)", "\\frac{a x}{b + 1}"],
    ["x^(-2)", "{x}^{-2}"],
    ["x * 2", "x \\cdot 2"],
    ["a - -b", "a - \\left(-b\\right)"],
    ["(x + 1)^2", "{\\left(x + 1\\right)}^{2}"],
    ["sin(x)^2", "{\\left(\\sin\\left(x\\right)\\right)}^{2}"],
    ["2 pi sqrt(x)", "2 \\pi  \\sqrt{x}"],
    ["-x^2", "-{x}^{2}"],
  ])("%s", (formula, tex) => {
    const result = formulaToTex(formula, ["x", "a", "b"]);
    expect(result).toBe(tex);
    expect(renderMath(result)).not.toBeNull();
  });
});
