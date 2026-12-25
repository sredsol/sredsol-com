/** Works out what a graph block draws. Shared by the server and the browser. */
import {
  FormulaError,
  isReserved,
  parseFormula,
  type Formula,
  type Values,
} from "./formula";

export const WIDTH = 640;
export const HEIGHT = 360;

export interface Slider {
  name: string;
  label: string;
  min: number;
  max: number;
  start: number;
  step: number;
}

export interface View {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface Graph {
  formula: string;
  sliders: Slider[];
  view: View;
}

const POINTS = 400;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

/** Removes floating-point noise such as 0.30000000000000004. */
export const tidy = (value: number) => Number(value.toPrecision(6));

function readSliders(value: unknown): Slider[] {
  if (!Array.isArray(value)) return [];
  const sliders = value.map((item): Slider => {
    const name = text(item?.name);
    if (!/^[a-z]+$/i.test(name)) {
      throw new FormulaError("Each slider needs a name made of letters only.");
    }
    if (isReserved(name)) {
      throw new FormulaError(`A slider can't be called "${name}".`);
    }
    const min = number(item.min, 0);
    const max = number(item.max, 10);
    if (min >= max) {
      throw new FormulaError(`Slider "${name}": the lowest must be below the highest.`);
    }
    const step = number(item.step, 0);
    return {
      name,
      label: text(item.label) || name,
      min,
      max,
      start: Math.min(max, Math.max(min, number(item.start, min))),
      step: step > 0 ? step : tidy((max - min) / 100),
    };
  });
  if (new Set(sliders.map(({ name }) => name)).size < sliders.length) {
    throw new FormulaError("Two sliders have the same name.");
  }
  return sliders;
}

export const startValues = (sliders: Slider[]): Values =>
  Object.fromEntries(sliders.map(({ name, start }) => [name, start]));

export const compile = ({ formula, sliders }: Pick<Graph, "formula" | "sliders">) =>
  parseFormula(formula, ["x", ...sliders.map(({ name }) => name)]);

function sample(formula: Formula, values: Values, xMin: number, xMax: number) {
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const x = xMin + ((xMax - xMin) * i) / POINTS;
    return { x, y: formula({ ...values, x }) };
  });
}

/** A y range that fits the curve at the start and at each end of each slider. */
function fitY(formula: Formula, sliders: Slider[], xMin: number, xMax: number) {
  const start = startValues(sliders);
  const settings = [
    start,
    ...sliders.flatMap(({ name, min, max }) => [
      { ...start, [name]: min },
      { ...start, [name]: max },
    ]),
  ];
  const ys = settings
    .flatMap((values) => sample(formula, values, xMin, xMax).map(({ y }) => y))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (!ys.length) return [-1, 1];
  // Leave out the extremes, or curves such as 1/x would look flat.
  const low = ys[Math.floor(ys.length * 0.02)];
  const high = ys[Math.ceil(ys.length * 0.98) - 1];
  const margin = (high - low) * 0.1 || Math.abs(high) * 0.5 || 1;
  return [low - margin, high + margin];
}

/** Reads a stored block. Throws a FormulaError the editor can act on. */
export function readGraph(node: Record<string, unknown>): Graph {
  const sliders = readSliders(node.sliders);
  const formula = text(node.formula);
  const run = compile({ formula, sliders });
  const xMin = number(node.xMin, -10);
  const xMax = number(node.xMax, 10);
  if (xMin >= xMax) throw new FormulaError('"x from" must be below "x to".');
  const [low, high] = fitY(run, sliders, xMin, xMax);
  const yMin = number(node.yMin, low);
  const yMax = number(node.yMax, high);
  if (yMin >= yMax) throw new FormulaError('"y from" must be below "y to".');
  return { formula, sliders, view: { xMin, xMax, yMin, yMax } };
}

export const toX = (view: View, x: number) =>
  ((x - view.xMin) / (view.xMax - view.xMin)) * WIDTH;
export const toY = (view: View, y: number) =>
  HEIGHT - ((y - view.yMin) / (view.yMax - view.yMin)) * HEIGHT;

/** SVG path of the curve, with gaps where the formula has no value or jumps. */
export function curve(formula: Formula, values: Values, view: View): string {
  let path = "";
  let last: number | undefined;
  for (const { x, y } of sample(formula, values, view.xMin, view.xMax)) {
    if (!Number.isFinite(y)) {
      last = undefined;
      continue;
    }
    // Far outside the graph is all the same, and huge numbers draw badly.
    const top = Math.min(2 * HEIGHT, Math.max(-HEIGHT, toY(view, y)));
    const jumps =
      last !== undefined &&
      ((last < 0 && top > HEIGHT) || (last > HEIGHT && top < 0));
    path += `${last === undefined || jumps ? "M" : "L"}${toX(view, x).toFixed(1)} ${top.toFixed(1)}`;
    last = top;
  }
  return path;
}

/** Round numbers for the grid, about `count` of them. */
export function ticks(min: number, max: number, count = 6): number[] {
  const rough = (max - min) / count;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = size * ([1, 2, 5, 10].find((n) => n * size >= rough) ?? 10);
  const result: number[] = [];
  for (let i = Math.ceil(min / step); tidy(i * step) <= max; i++) {
    result.push(tidy(i * step));
  }
  return result;
}
