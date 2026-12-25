import { expect, test, type APIRequestContext } from "@playwright/test";

/** Wording that belongs to the starter template, or claims nobody measured. */
const FORBIDDEN = [
  /\bstarter\b/i,
  /\btemplate\b/i,
  /lorem ipsum/i,
  /placeholder copy/i,
  /example\.com/i,
  /Jakarta/i,
  /Astro (\+ )?EmDash/i,
  /systems? (status: )?operational/i,
  /\bOPERATIONAL\b/,
  /LIVE STREAM/i,
  /\/\/ (ONLINE|SYNCED|STREAMING|ACTIVE)\b/,
  /\bGFLOP/i,
  /\b\d+(\.\d+)?\s?(ms|kHz|FPS)\b/,
];

const visibleText = (html: string) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    // Attributes such as alt, title and content are read by people too.
    .replace(/\s(?:class|style|id|href|src|data-[\w-]+)="[^"]*"/gi, " ");

async function crawl(request: APIRequestContext) {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const queue = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname,
  );
  const pages = new Map<string, { status: number; html: string }>();
  for (const path of queue) {
    if (pages.has(path)) continue;
    const response = await request.get(path);
    const html = await response.text();
    pages.set(path, { status: response.status(), html });
    if (!response.headers()["content-type"]?.includes("text/html")) continue;
    for (const [, href] of html.matchAll(/<a\b[^>]*\shref="(\/[^"#?]*)/g)) {
      if (!href.startsWith("/_emdash")) queue.push(href);
    }
  }
  return pages;
}

test("no page has template wording, invented readings or dead links", async ({
  request,
}) => {
  const pages = await crawl(request);
  for (const path of [
    "/",
    "/explorations/learning-os",
    "/thinking/test-article",
    "/contact",
    "/privacy",
    "/terms",
  ])
    expect([...pages.keys()], "sitemap or links reach it").toContain(path);

  const problems: string[] = [];
  for (const [path, { status, html }] of pages) {
    if (status !== 200) problems.push(`${path} returned ${status}`);
    const text = visibleText(html);
    for (const pattern of FORBIDDEN) {
      const match = text.match(pattern);
      if (match) problems.push(`${path} contains "${match[0]}"`);
    }
  }
  expect(problems).toEqual([]);
});

test("feeds and llms.txt point at the article's only URL", async ({
  request,
}) => {
  for (const path of ["/rss.xml", "/sitemap.xml", "/llms.txt"]) {
    const text = await (await request.get(path)).text();
    expect(text, path).toContain(
      "https://sredsol.com/thinking/test-article",
    );
    expect(text, path).not.toContain("/blog");
  }
});

test("old addresses redirect and removed ones are gone", async ({ request }) => {
  for (const [from, to] of [
    ["/blog", "/thinking"],
    ["/blog/test-article", "/thinking/test-article"],
    ["/about", "/company"],
  ]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(301);
    expect(response.headers().location, from).toBe(to);
  }
  for (const path of ["/pricing", "/services", "/docs", "/thinking/nope"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toContain("Back to Home");
  }
});

test("social image is an absolute PNG address that works", async ({
  page,
  request,
}) => {
  for (const path of ["/", "/lab", "/thinking/test-article"]) {
    await page.goto(path);
    const url = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(url).toMatch(/^https:\/\/sredsol\.com\/og\/.+\.png$/);
    const response = await request.get(new URL(url!).pathname);
    expect(response.headers()["content-type"]).toBe("image/png");
    expect((await response.body()).subarray(1, 4).toString()).toBe("PNG");
  }
});

test("search finds an article by its body text", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-search-trigger]").first().click();
  await page.locator("[data-search-input]").fill("zephyrlength");
  await page.locator(".search-modal__result").first().click();
  await expect(page).toHaveURL(/\/thinking\/test-article$/);
  await expect(page.locator("h1")).toHaveText("Pendulum observation notes");
});

test("article shows its canonical address and share buttons", async ({
  page,
}) => {
  await page.goto("/thinking/test-article");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://sredsol.com/thinking/test-article",
  );
  await expect(
    page.locator(".share-buttons__btn:visible").first(),
  ).toBeVisible();
});

test("contact page offers the company address", async ({ page }) => {
  await page.goto("/contact");
  await expect(
    page.locator('a[href="mailto:contact@sredsol.com"]'),
  ).toBeVisible();
});
