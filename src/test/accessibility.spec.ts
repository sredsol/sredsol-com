import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  "/",
  "/learning-os",
  "/studios",
  "/for-schools",
  "/technology",
  "/research",
  "/company",
  "/partnerships",
  "/contact",
  "/privacy",
  "/programmes/test-programme",
  "/thinking/test-interactives",
  "/not-a-page",
];

async function problems(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations.flatMap(({ id, nodes }) =>
    nodes.map((node) => `${id}: ${node.target.join(" ")} ${node.failureSummary}`),
  );
}

for (const colorScheme of ["light", "dark"] as const) {
  for (const path of PAGES) {
    test(`${path} has no known accessibility problems (${colorScheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      if (colorScheme === "dark") {
        await page.evaluate(() => document.documentElement.classList.add("dark"));
      }
      expect(await problems(page)).toEqual([]);
    });
  }
}

test("every page fits a phone and can be reached with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of PAGES) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus"), path).toHaveText(/skip to/i);
  }
});

test("a visitor can find the form from a phone with only the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: /menu/i }).focus();
  await page.keyboard.press("Enter");
  const link = page
    .getByRole("link", { name: "Request a proposal" })
    .locator("visible=true")
    .first();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/contact/);
  await expect(page.getByLabel(/name/i).first()).toBeVisible();
});
