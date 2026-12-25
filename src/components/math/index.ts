import MathText from "./MathText.astro";
import PlainCode from "./PlainCode.astro";

export { default as Math } from "./Math.astro";
export { MathText };

/** Give these to PortableText to draw $…$ in CMS text. */
export const mathComponents = { text: MathText, mark: { code: PlainCode } };
