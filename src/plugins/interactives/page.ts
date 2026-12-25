/** Interactive pages: complete HTML pages that an editor adds to an article. */

export interface InteractivePage {
  title: string;
  html: string;
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export const DEFAULT_HEIGHT = 520;

export const frameHeight = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(1200, Math.max(200, Math.round(value)))
    : DEFAULT_HEIGHT;

/** Address of a block's page. The article page's `frame-src` depends on it. */
export const FRAME_PATH = "/interactives/";
export const frameAddress = (article: string, key: string) =>
  `${FRAME_PATH}${encodeURIComponent(article)}/${encodeURIComponent(key)}`;

/** Finds a block's page in an article's content. */
export function findPage(
  blocks: { _type: string; [key: string]: unknown }[],
  key: string,
): InteractivePage | null {
  const block = blocks.find(
    (item) => item._type === "interactivePage" && item._key === key,
  );
  const html = text(block?.html);
  return html ? { title: text(block?.title) || "Interactive", html } : null;
}

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Editors may paste a whole page or only its contents. */
export function toDocument({ title, html }: InteractivePage): string {
  if (/<html[\s>]/i.test(html)) {
    return /^<!doctype/i.test(html) ? html : `<!DOCTYPE html>\n${html}`;
  }
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
</head>
<body>
${html}
</body>
</html>`;
}

/** Public code libraries that interactive pages may load, such as three.js. */
const LIBRARIES = [
  "https://unpkg.com",
  "https://cdn.jsdelivr.net",
  "https://cdnjs.cloudflare.com",
].join(" ");

/**
 * The page may run any script, so it gets nothing else. `sandbox` without
 * `allow-same-origin` cuts it off from the site's cookies, storage and CMS,
 * even when its address is opened directly, and it can't send data anywhere.
 */
export const PAGE_POLICY = [
  "sandbox allow-scripts allow-pointer-lock",
  "default-src 'none'",
  `script-src 'unsafe-inline' blob: ${LIBRARIES}`,
  "worker-src blob:",
  `style-src 'unsafe-inline' ${LIBRARIES}`,
  `font-src data: ${LIBRARIES}`,
  `img-src 'self' data: blob: ${LIBRARIES}`,
  "media-src 'self' data: blob:",
  "connect-src data: blob:",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
].join("; ");
