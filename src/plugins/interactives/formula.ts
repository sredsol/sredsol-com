/**
 * Reads formulas such as "a sin(2x) + 1" without `eval`, which the site's
 * security policy blocks. Runs on the server and in the browser.
 */

export type Values = Record<string, number>;
export type Formula = (values: Values) => number;

/** A mistake in a formula or block, worded for the editor who wrote it. */
export class FormulaError extends Error {}

const FUNCTIONS: Record<string, (value: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  floor: Math.floor,
  round: Math.round,
};
const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E };

const TOKEN = /\s*(\d+\.?\d*|\.\d+|[a-z]+|[-+*/^()])/iy;

/** Names a slider can't use. */
export const isReserved = (name: string) =>
  name === "x" || Object.hasOwn(FUNCTIONS, name) || Object.hasOwn(CONSTANTS, name);

function tokenize(source: string): string[] {
  const text = source
    .replace(/[−–]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/π/g, "pi")
    .trim();
  const tokens: string[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(text);
    if (!match) {
      throw new FormulaError(`"${text.slice(start).trim()[0]}" can't be used in a formula.`);
    }
    tokens.push(match[1]);
  }
  return tokens;
}

/** How each function is written in TeX, around its input. */
const WRITTEN: Record<string, (inside: string) => string> = {
  sqrt: (x) => `\\sqrt{${x}}`,
  abs: (x) => `\\left|${x}\\right|`,
  floor: (x) => `\\left\\lfloor ${x}\\right\\rfloor`,
  round: (x) => `\\operatorname{round}\\left(${x}\\right)`,
  asin: (x) => `\\arcsin\\left(${x}\\right)`,
  acos: (x) => `\\arccos\\left(${x}\\right)`,
  atan: (x) => `\\arctan\\left(${x}\\right)`,
};

interface Part {
  run: Formula;
  tex: string;
  /** The TeX inside its own brackets, for places that need none. */
  inside?: string;
  /** Needs brackets before it can be raised to a power. */
  wide?: boolean;
}

const brackets = (tex: string) => `\\left(${tex}\\right)`;
const inner = (part: Part) => part.inside ?? part.tex;

function read(source: string, names: string[]): Part {
  // Deep nesting would overflow the stack.
  if (source.length > 300) throw new FormulaError("The formula is too long.");
  const tokens = tokenize(source);
  if (!tokens.length) throw new FormulaError("The formula is empty.");
  let position = 0;
  const peek = () => tokens[position];
  const startsValue = (token: string | undefined) =>
    token !== undefined && /^[\d.a-z(]/i.test(token);

  function sum(): Part {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const symbol = tokens[position++];
      const sign = symbol === "+" ? 1 : -1;
      const a = left;
      const b = product();
      left = {
        run: (values) => a.run(values) + sign * b.run(values),
        tex: `${a.tex} ${symbol} ${b.tex.startsWith("-") ? brackets(b.tex) : b.tex}`,
      };
    }
    return left;
  }

  function product(): Part {
    let left = signed();
    // "2x" and "a sin(x)" multiply without a sign.
    while (peek() === "*" || peek() === "/" || startsValue(peek())) {
      const divide = peek() === "/";
      if (!startsValue(peek())) position++;
      const a = left;
      const b = signed();
      if (divide) {
        left = {
          run: (values) => a.run(values) / b.run(values),
          tex: `\\frac{${inner(a)}}{${inner(b)}}`,
          wide: true,
        };
      } else {
        const right = b.tex.startsWith("-") ? brackets(b.tex) : b.tex;
        left = {
          run: (values) => a.run(values) * b.run(values),
          tex: `${a.tex} ${/^[\d.]/.test(right) ? "\\cdot " : ""}${right}`,
        };
      }
    }
    return left;
  }

  function signed(): Part {
    if (peek() === "-") {
      position++;
      const value = signed();
      return {
        run: (values) => -value.run(values),
        tex: `-${value.tex.startsWith("-") ? brackets(value.tex) : value.tex}`,
      };
    }
    if (peek() === "+") position++;
    return power();
  }

  function power(): Part {
    const base = value();
    if (peek() !== "^") return base;
    position++;
    // Right to left, so 2^3^2 is 2^9, and the exponent may be negative.
    const exponent = signed();
    return {
      run: (values) => base.run(values) ** exponent.run(values),
      tex: `{${base.wide ? brackets(base.tex) : base.tex}}^{${inner(exponent)}}`,
    };
  }

  function bracket(): Part {
    if (tokens[position++] !== "(") throw new FormulaError("A bracket is missing.");
    const { run, tex } = sum();
    if (tokens[position++] !== ")") {
      throw new FormulaError("A closing bracket is missing.");
    }
    return { run, tex: brackets(tex), inside: tex };
  }

  function value(): Part {
    const token = peek();
    if (token === undefined) throw new FormulaError("The formula stops too early.");
    if (token === "(") return bracket();
    position++;
    if (/^[\d.]/.test(token)) {
      const number = Number(token);
      return { run: () => number, tex: token };
    }
    if (names.includes(token)) {
      return { run: (values) => values[token], tex: nameToTex(token) };
    }
    if (Object.hasOwn(CONSTANTS, token)) {
      return { run: () => CONSTANTS[token], tex: token === "pi" ? "\\pi " : token };
    }
    if (Object.hasOwn(FUNCTIONS, token)) {
      const call = FUNCTIONS[token];
      const { run, tex, inside } = bracket();
      return {
        run: (values) => call(run(values)),
        tex: WRITTEN[token]?.(inside ?? tex) ?? `\\${token}${tex}`,
        wide: token !== "sqrt" && token !== "abs" && token !== "floor",
      };
    }
    throw new FormulaError(
      /^[a-z]/i.test(token)
        ? `"${token}" is not a slider or a known function.`
        : `"${token}" is in the wrong place.`,
    );
  }

  const formula = sum();
  if (position < tokens.length) {
    throw new FormulaError(`"${peek()}" is in the wrong place.`);
  }
  return formula;
}

/** One letter is slanted, as in print. A word stays upright. */
export const nameToTex = (name: string) =>
  name.length === 1 ? name : `\\mathrm{${name}}`;

/** `names` are the values the formula may use, such as x and the sliders. */
export const parseFormula = (source: string, names: string[]): Formula =>
  read(source, names).run;

/** The same formula as TeX, to show it the way people write it. */
export const formulaToTex = (source: string, names: string[]): string =>
  read(source, names).tex;
