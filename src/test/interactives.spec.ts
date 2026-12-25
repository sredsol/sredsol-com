import { expect, test } from "@playwright/test";

const ARTICLE = "/thinking/test-interactives";
const PAGE = "/interactives/test-interactives/page1";

test("sliders redraw the graph and can be reset", async ({ page }) => {
  await page.goto(ARTICLE);
  const graph = page.getByRole("region", { name: "Waves" });
  const line = graph.locator("[data-curve]");
  const start = await line.getAttribute("d");
  expect(start).toMatch(/^M/);
  await expect(
    graph.getByRole("img", { name: "A wave that repeats" }),
  ).toBeVisible();

  const height = graph.getByRole("slider", { name: "Height" });
  await height.focus();
  await page.keyboard.press("ArrowRight");
  await expect(graph.locator("output").first()).toHaveText("1.5");
  await expect(line).not.toHaveAttribute("d", start ?? "");
  await graph.getByRole("button", { name: "Back to the start" }).click();
  await expect(line).toHaveAttribute("d", start ?? "");

  // A mistake is explained instead of breaking the article.
  await expect(page.getByRole("region", { name: "Unfinished" })).toContainText(
    '"a" is not a slider',
  );
});

test("math is drawn in sentences and on its own line", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(ARTICLE);
  const text = page.locator(".thinking-content > p").first();
  await expect(text.locator("math")).toHaveCount(2);
  await expect(text).toContainText("Tickets cost $5 or $10.");
  await expect(text.locator("code")).toHaveText("$HOME$");

  const equation = page.locator(".equation").first();
  await expect(equation.locator("figcaption math")).toHaveCount(1);
  // The fonts and styles arrive, and a long equation scrolls in its own box.
  await expect
    .poll(() => page.evaluate(() => document.fonts.check("16px KaTeX_Math")))
    .toBe(true);
  const { box, inside, page: over } = await equation
    .locator(".equation__math")
    .evaluate((element) => ({
      box: element.clientWidth,
      inside: element.scrollWidth,
      page: document.documentElement.scrollWidth - innerWidth,
    }));
  expect(inside).toBeGreaterThan(box);
  expect(over).toBe(0);
  await expect(page.locator(".equation").nth(1)).toContainText("can't be drawn yet");
  await expect(page.locator(".graph__formula math").first()).toBeAttached();

  // Other pages don't download any of it.
  await page.goto("/company");
  expect(await page.content()).not.toContain("katex.min");
});

test("an article without a date shows when it was published", async ({ page }) => {
  await page.goto(ARTICLE);
  await expect(page.locator("main")).toContainText(
    String(new Date().getUTCFullYear()),
  );
  await expect(page.locator("main")).not.toContainText("1970");
});

test("a question can be answered, checked and explained", async ({ page }) => {
  await page.goto(ARTICLE);
  const question = page.locator("interactive-question");
  const result = question.getByRole("status");
  const check = question.getByRole("button", { name: "Check" });
  await check.click();
  await expect(result).toHaveText("Choose an answer first.");
  await question.getByLabel("Its mass").check();
  await check.click();
  await expect(result).toContainText("Not quite");
  await expect(question.getByText("The mass cancels out.")).toBeHidden();
  await question.getByLabel("Its length").check();
  await check.click();
  await expect(result).toHaveText("Yes, that's right.");
  await expect(question.getByText("The mass cancels out.")).toBeVisible();
});

test("an interactive page starts on request, cut off from the site", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto(ARTICLE);
  const block = page.getByRole("region", { name: "Counter" });
  await expect(block).toContainText("SIMULATION");
  await expect(page.locator("iframe")).toHaveCount(0);

  await block.getByRole("link", { name: "Start" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("sandbox", /allow-scripts/);
  await expect(page.locator("iframe")).not.toHaveAttribute(
    "sandbox",
    /allow-same-origin/,
  );
  const frame = page.frameLocator("iframe");
  await frame.getByRole("button", { name: "Count" }).click();
  await expect(frame.locator("output")).toHaveText("1");
  await expect(frame.locator("#access")).toHaveText(
    "cookies closed, network closed",
  );

  // The same limits hold when the page is opened directly.
  await page.goto(PAGE);
  await expect(page.locator("#access")).toHaveText(
    "cookies closed, network closed",
  );
  expect(problems).toEqual([]);
});

test("interactive pages have a strict policy and drafts stay hidden", async ({
  request,
}) => {
  const headers = (await request.get(PAGE)).headers();
  expect(headers["content-security-policy"]).toMatch(/^sandbox allow-scripts/);
  expect(headers["content-security-policy"]).not.toContain("allow-same-origin");
  expect(headers["x-robots-tag"]).toContain("noindex");

  const policy = async (path: string) =>
    (await request.get(path)).headers()["content-security-policy"];
  expect(await policy(ARTICLE)).toContain("frame-src 'self'");
  expect(await policy("/thinking/test-article")).toContain("frame-src 'none'");

  for (const path of [
    "/interactives/test-draft/page1",
    "/interactives/test-interactives/graph1",
    "/interactives/test-interactives/nope",
    "/interactives/nope/page1",
  ]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("the graph, the answer and the page are still there", async ({ page }) => {
    await page.goto(ARTICLE);
    await expect(page.locator("[data-curve]")).toHaveAttribute("d", /^M/);
    await expect(page.locator("interactive-graph input").first()).toBeHidden();
    await page.getByText("Show the answer").click();
    await expect(page.getByText("The mass cancels out.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Start" })).toHaveAttribute(
      "href",
      PAGE,
    );
  });
});
