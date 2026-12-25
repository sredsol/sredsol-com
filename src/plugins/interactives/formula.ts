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

/** `names` are the values the formula may use, such as x and the sliders. */
export function parseFormula(source: string, names: string[]): Formula {
  // Deep nesting would overflow the stack.
  if (source.length > 300) throw new FormulaError("The formula is too long.");
  const tokens = tokenize(source);
  if (!tokens.length) throw new FormulaError("The formula is empty.");
  let position = 0;
  const peek = () => tokens[position];
  const startsValue = (token: string | undefined) =>
    token !== undefined && /^[\d.a-z(]/i.test(token);

  function sum(): Formula {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const sign = tokens[position++] === "+" ? 1 : -1;
      const a = left;
      const b = product();
      left = (values) => a(values) + sign * b(values);
    }
    return left;
  }

  function product(): Formula {
    let left = signed();
    // "2x" and "a sin(x)" multiply without a sign.
    while (peek() === "*" || peek() === "/" || startsValue(peek())) {
      const divide = peek() === "/";
      if (!startsValue(peek())) position++;
      const a = left;
      const b = signed();
      left = divide
        ? (values) => a(values) / b(values)
        : (values) => a(values) * b(values);
    }
    return left;
  }

  function signed(): Formula {
    if (peek() === "-") {
      position++;
      const value = signed();
      return (values) => -value(values);
    }
    if (peek() === "+") position++;
    return power();
  }

  function power(): Formula {
    const base = value();
    if (peek() !== "^") return base;
    position++;
    // Right to left, so 2^3^2 is 2^9, and the exponent may be negative.
    const exponent = signed();
    return (values) => base(values) ** exponent(values);
  }

  function bracket(): Formula {
    if (tokens[position++] !== "(") throw new FormulaError("A bracket is missing.");
    const inside = sum();
    if (tokens[position++] !== ")") {
      throw new FormulaError("A closing bracket is missing.");
    }
    return inside;
  }

  function value(): Formula {
    const token = peek();
    if (token === undefined) throw new FormulaError("The formula stops too early.");
    if (token === "(") return bracket();
    position++;
    if (/^[\d.]/.test(token)) {
      const number = Number(token);
      return () => number;
    }
    if (names.includes(token)) return (values) => values[token];
    if (Object.hasOwn(CONSTANTS, token)) return () => CONSTANTS[token];
    if (Object.hasOwn(FUNCTIONS, token)) {
      const run = FUNCTIONS[token];
      const inside = bracket();
      return (values) => run(inside(values));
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
