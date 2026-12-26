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
    "/studios",
    "/research",
    "/thinking/test-article",
    "/learning-os",
    "/for-schools",
    "/technology",
    "/company",
    "/partnerships",
    "/programmes/test-programme",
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

test("only partners who agreed to it are named", async ({ page, request }) => {
  await page.goto("/partnerships");
  await expect(page.getByRole("link", { name: "Banyan Test School" })).toHaveAttribute(
    "href",
    "https://banyan.test/",
  );
  await expect(page.getByText("School · Agreement signed")).toBeVisible();
  for (const path of ["/partnerships", "/search.json?q=test%20school"]) {
    const text = await (await request.get(path)).text();
    expect(text, path).not.toContain("Unconfirmed Test School");
    expect(text, path).not.toContain("Draft Test School");
  }
});

test("each kind of partner reaches the right enquiry form", async ({ page }) => {
  for (const [link, topic] of [
    ["Request a proposal for your school", "school"],
    ["Talk to us about research and teacher education", "research"],
    ["Propose a partnership", "partnership"],
  ] as const) {
    await page.goto("/partnerships");
    await page.locator(".content-section").getByRole("link", { name: link }).click();
    await expect(page.getByLabel("What is it about?")).toHaveValue(topic);
  }
});

test("old article links lead to the blog", async ({ request }) => {
  for (const [from, to] of [
    ["/post/mathart-i", "mathart-i/"],
    ["/post/mathart-i/", "mathart-i/"],
    ["/post/mathart-i?ref=x", "mathart-i/?ref=x"],
    ["/post", ""],
    ["/post//evil.example", "evil.example/"],
  ]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(301);
    expect(response.headers().location, from).toBe(
      `https://blog.sredsol.com/${to}`,
    );
  }
});

test("old addresses redirect and removed ones are gone", async ({ request }) => {
  for (const [from, to] of [
    ["/thinking", "/research"],
    ["/blog", "/research"],
    ["/services", "/for-schools"],
    ["/programmes", "/for-schools"],
    ["/blog/test-article", "/thinking/test-article"],
    ["/about", "/company"],
    ["/team", "/company"],
    ["/our-clients", "/company"],
    ["/client-success", "/company"],
    ["/docs", "/learning-os"],
    ["/appointment", "/contact"],
    ["/privacy-policy", "/privacy"],
    ["/lab", "/studios"],
    ["/explorations", "/studios"],
    ["/explorations/learning-os", "/learning-os"],
    ["/explorations/math-art", "/studios"],
  ]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(301);
    expect(response.headers().location, from).toBe(to);
  }
  for (const path of [
    "/pricing",
    "/thinking/nope",
    // Drafts that come with the site stay hidden until someone publishes them.
    "/programmes/teacher-development",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toContain("Back to Home");
  }
});

test("social image is an absolute PNG address that works", async ({
  page,
  request,
}) => {
  for (const path of ["/", "/learning-os", "/thinking/test-article"]) {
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

test("the studios page shows the eight ways and what students made", async ({
  page,
}) => {
  await page.goto("/studios");
  await expect(page.locator("h1")).toHaveText("What does it mean to explore?");
  for (const verb of [
    "Construct",
    "Reason",
    "Experiment",
    "Explore",
    "Investigate",
    "Explain",
    "Listen",
    "Make",
  ])
    await expect(
      page.getByRole("heading", { name: verb, exact: true }),
    ).toBeVisible();
  // MathArt has no verb, so it appears only with the student work.
  await expect(page.getByText("MathArt Studio")).toHaveCount(1);
  await page.getByRole("link", { name: "Ask about the Studios" }).click();
  await expect(page.getByLabel("What is it about?")).toHaveValue("studios");
});

test("a studio added in the CMS appears everywhere it should", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.getByText("How high is the brackwater?")).toBeVisible();
  await page.goto("/studios");
  await expect(page.getByRole("heading", { name: "Measure" })).toBeVisible();
  await expect(page.getByText("Hidden Draft Studio")).toHaveCount(0);

  const llms = await (await request.get("/llms.txt")).text();
  expect(llms).toContain("How high is the brackwater?");
  for (const path of ["/sitemap.xml", "/llms.txt"]) {
    const text = await (await request.get(path)).text();
    expect(text, path).toContain("/studios");
    expect(text, path).toContain("/programmes/test-programme");
    expect(text, path).not.toContain("test-draft");
  }
  const { results } = await (
    await request.get("/search.json?q=brackwater")
  ).json();
  expect(results[0].path).toBe("/studios");
  expect((await request.get("/thinking/test-draft")).status()).toBe(404);
});

test("a picture shows with its description, and only where one is set", async ({
  page,
}) => {
  await page.goto("/studios");
  const pictures = page.locator("#ways figure img");
  await expect(pictures).toHaveCount(1);
  await expect(pictures).toHaveAttribute("alt", "A tide pole beside a jetty.");
  // Our own drawing stands in for a picture on the Math card.
  await expect(page.locator("#ways .way__panel .tiles")).toHaveCount(1);
  await page.goto("/learning-os");
  await expect(page.locator(".page-hero figure")).toHaveCount(0);
});

test("no page embeds a Studio or links to one", async ({ request }) => {
  const problems: string[] = [];
  for (const [path, { html }] of await crawl(request)) {
    if (/<(iframe|embed|object|frame)\b/i.test(html))
      problems.push(`${path} embeds another page`);
    for (const [, href] of html.matchAll(/<a\b[^>]*\shref="(https?:[^"]+)"/g)) {
      const { hostname, pathname } = new URL(href);
      // The company's own subdomains hold LearningOS and the Studios.
      if (hostname.endsWith(".sredsol.com") || /studio/i.test(pathname))
        problems.push(`${path} links to ${href}`);
    }
  }
  expect(problems).toEqual([]);

  const policy = (await request.get("/studios")).headers()[
    "content-security-policy"
  ];
  expect(policy).toContain("frame-src 'none'");
});

test("a published programme is listed for schools", async ({ page }) => {
  await page.goto("/");
  await page
    .locator(".header__list")
    .getByRole("link", { name: "For Schools" })
    .click();
  await expect(page).toHaveURL(/\/for-schools$/);
  await expect(page.locator(".programmes li")).toHaveCount(1);
  await page.getByRole("link", { name: "Test Workshop" }).click();
  await expect(page).toHaveURL(/\/programmes\/test-programme$/);
});

test("the menu leads to every main page and a proposal", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".header__list a")).toHaveText([
    "LearningOS",
    "Studios",
    "For Schools",
    "Partnerships",
    "Research",
    "Company",
  ]);
  await expect(page.locator('a[href^="/lab"]')).toHaveCount(0);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Request a proposal" })
    .click();
  await expect(page.getByLabel("What is it about?")).toHaveValue("school");
});

test("planned services are marked as upcoming and lead to the form", async ({
  page,
}) => {
  await page.goto("/");
  const upcoming = page.locator("#upcoming");
  await expect(upcoming.getByRole("heading", { level: 3 })).toHaveCount(3);
  await expect(upcoming).toContainText("None is open yet");
  await upcoming.getByRole("link", { name: "Tell us you're interested" }).click();
  await expect(page.getByLabel("What is it about?")).toHaveValue("upcoming");
});

test("LearningOS shows the seven steps in order", async ({ page }) => {
  await page.goto("/learning-os");
  await expect(page.locator(".flow li h3")).toHaveText([
    "Teacher invitation",
    "Explore and create",
    "Save evidence",
    "Reflect and question",
    "Teacher review",
    "Author knowledge",
    "Approve and share",
  ]);
});

test("research can be filtered by type", async ({ page }) => {
  await page.goto("/research");
  await page
    .getByRole("navigation", { name: "Filter by type" })
    .getByRole("link", { name: "Report" })
    .click();
  await expect(page).toHaveURL(/type=report$/);
  await expect(page.locator(".thinking-card")).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://sredsol.com/research",
  );
  await page.locator(".thinking-card__link").click();
  await expect(
    page.locator(".header__list").getByRole("link", { name: "Research" }),
  ).toHaveAttribute("aria-current", "true");
});
