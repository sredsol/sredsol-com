import { describe, expect, it } from "vitest";
import { parseFormula } from "../../plugins/interactives/formula";
import { curve, readGraph, compile, ticks } from "../../plugins/interactives/graph";
import { findPage, toDocument } from "../../plugins/interactives/page";

const at = (formula: string, values = {}) =>
  parseFormula(formula, ["x", "a"])({ x: 2, a: 3, ...values });

describe("formulas", () => {
  it.each([
    ["1 + 2 * 3", 7],
    ["(1 + 2) * 3", 9],
    ["8 - 3 - 2", 3],
    ["12 / 3 / 2", 2],
    ["2x", 4],
    ["2x^2", 8],
    ["-x^2", -4],
    ["2^-1", 0.5],
    ["2^3^2", 512],
    ["a(x + 1)", 9],
    ["a sin(0) + 1", 1],
    ["x × 3 − 1", 5],
    ["sqrt(abs(-16))", 4],
    ["ln(e)", 1],
  ])("%s", (formula, result) => {
    expect(at(formula)).toBeCloseTo(result, 10);
  });

  it.each([
    ["", "empty"],
    ["2 +", "too early"],
    ["(x", "closing bracket"],
    ["sin x", "bracket"],
    ["b * x", '"b" is not a slider'],
    ["constructor", "not a slider"],
    ["x)", "wrong place"],
    ["alert`1`", "can't be used"],
    ["(".repeat(5000), "too long"],
  ])("explains what is wrong with %j", (formula, message) => {
    expect(() => at(formula)).toThrow(message);
  });
});

describe("graphs", () => {
  it("keeps the start inside the slider and chooses a y range", () => {
    const graph = readGraph({
      formula: "a x",
      sliders: [{ name: "a", min: 1, max: 2, start: 9 }],
    });
    expect(graph.sliders[0]).toMatchObject({ start: 2, label: "a", step: 0.01 });
    expect(graph.view).toMatchObject({ xMin: -10, xMax: 10 });
    expect(graph.view.yMax).toBeGreaterThan(18);
  });

  it.each([
    [{ formula: "x", sliders: [{ name: "x" }] }, 'can\'t be called "x"'],
    [{ formula: "x", sliders: [{ name: "a" }, { name: "a" }] }, "same name"],
    [{ formula: "x", sliders: [{ name: "a", min: 5, max: 1 }] }, "lowest"],
    [{ formula: "x", xMin: 5, xMax: 1 }, "x from"],
  ])("rejects a block that can't work", (node, message) => {
    expect(() => readGraph(node)).toThrow(message);
  });

  it("leaves gaps where a curve has no value or jumps", () => {
    const pieces = (formula: string) => {
      const graph = readGraph({ formula, xMin: -4, xMax: 4, yMin: -5, yMax: 5 });
      return curve(compile(graph), {}, graph.view).match(/M/g)?.length;
    };
    expect(pieces("x")).toBe(1);
    expect(pieces("1/x")).toBe(2);
    expect(pieces("tan(x)")).toBe(3);
    expect(curve(() => NaN, {}, { xMin: 0, xMax: 1, yMin: 0, yMax: 1 })).toBe("");
  });

  it("uses round numbers for the grid", () => {
    expect(ticks(-10, 10)).toEqual([-10, -5, 0, 5, 10]);
    expect(ticks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
  });
});

describe("interactive pages", () => {
  it("finds a page by its key and ignores other blocks", () => {
    const blocks = [
      { _type: "htmlBlock", _key: "one", html: "<p>No</p>" },
      { _type: "interactivePage", _key: "two", html: "<p>Yes</p>" },
    ];
    expect(findPage(blocks, "one")).toBeNull();
    expect(findPage(blocks, "two")?.html).toBe("<p>Yes</p>");
  });

  it("completes a fragment and keeps a whole page as it is", () => {
    const fragment = toDocument({ title: "A <b>", html: "<p>Hi</p>" });
    expect(fragment).toContain("<title>A &lt;b&gt;</title>");
    expect(fragment).toContain("<p>Hi</p>");
    const whole = "<!DOCTYPE html>\n<html><body>Hi</body></html>";
    expect(toDocument({ title: "", html: whole })).toBe(whole);
  });
});
