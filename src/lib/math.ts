/** Equations written as TeX, drawn on the server so readers need no scripts. */
import katex from "katex";
import "katex/contrib/mhchem"; // chemistry: \ce{H2O}

/** What the editor's automatic typography changes while someone types TeX. */
const TYPED: Record<string, string> = {
  "½": "\\frac{1}{2}",
  "¼": "\\frac{1}{4}",
  "¾": "\\frac{3}{4}",
  "—": "--",
  "“": '"',
  "”": '"',
  "‘": "'",
  "’": "'",
};

/** HTML for an equation, with MathML for screen readers. Null when it has a mistake. */
export function renderMath(tex: string, display = false): string | null {
  const source = tex.replace(/[½¼¾—“”‘’]/g, (character) => TYPED[character]);
  // Nobody writes a longer one by hand, and nesting costs time.
  if (!source.trim() || source.length > 2000) return null;
  try {
    return katex.renderToString(source, {
      displayMode: display,
      output: "htmlAndMathml",
      strict: "ignore",
      trust: false,
      maxExpand: 200,
      maxSize: 20,
    });
  } catch {
    return null;
  }
}

export interface TextPart {
  text: string;
  math: boolean;
}

/**
 * Text between dollar signs is math: "a period $T$ of 2 s". As in Pandoc, a
 * dollar beside a space or before a digit is money: "$5 or $10". "\$" is
 * always a plain dollar.
 */
const INLINE = /(?<!\\)\$(?!\s)((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d)/g;

export function splitMath(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const plain = (value: string) => {
    if (value) parts.push({ text: value.replaceAll("\\$", "$"), math: false });
  };
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    plain(text.slice(end, match.index));
    parts.push({ text: match[1], math: true });
    end = match.index + match[0].length;
  }
  plain(text.slice(end));
  return parts;
}

/** The same text without the dollar signs, for places that show plain text. */
export const withoutMathSigns = (text: string) =>
  splitMath(text)
    .map((part) => part.text)
    .join("");
