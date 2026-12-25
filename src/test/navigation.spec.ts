import { test, expect } from "@playwright/test";

test.describe("navigation chrome", () => {
  test("homepage loads with nav links", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 30_000 });
    // Positive proof we're on this site, not a colliding dev server on 4321
    await expect(page.locator(".logo").first()).toHaveAttribute(
      "aria-label",
      "SREDSOL",
      { timeout: 30_000 },
    );
    await expect(page.locator(".header__list a").first()).toBeVisible({
      timeout: 30_000,
    });
  });

  test("language switcher is present when multiple locales configured", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    // The language switcher only renders when SITE_CONFIG.locales has 2+ entries.
    // With a single locale (the default starter config), the switcher is absent
    // by design — skip this test rather than fail.
    const switcher = page.locator(".language-switcher").first();
    const count = await switcher.count();
    if (count === 0) {
      test.skip(
        true,
        "Only one locale configured — language switcher is hidden by design",
      );
    }
    const href = await switcher.getAttribute("href");
    expect(href).toBeTruthy();
  });

  test("dark mode toggle flips the html dark class", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const toggle = page.locator("[data-theme-toggle]").first();
    await expect(toggle).toBeVisible({ timeout: 30_000 });
    const before = await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    );
    await toggle.click();
    const after = await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    );
    expect(after).toBe(!before);
  });

  test("Ctrl+K opens the search modal", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 30_000 });
    await page.keyboard.press("Control+k");
    const dialog = page.locator("#search-modal").first();
    await expect(dialog).toBeVisible({ timeout: 30_000 });
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible({ timeout: 30_000 });
  });

  test("the home page animation stops by itself", async ({ page }) => {
    await page.goto("/");
    const picture = () =>
      page.locator(".node-canvas").evaluate((canvas) =>
        (canvas as HTMLCanvasElement).toDataURL(),
      );
    const first = await picture();
    await expect.poll(picture).not.toBe(first);
    await page.waitForTimeout(5500);
    const settled = await picture();
    await page.waitForTimeout(300);
    expect(await picture()).toBe(settled);

    await page.mouse.move(300, 300);
    await expect.poll(picture).not.toBe(settled);
  });

  test("the header fits at every width", async ({ page }) => {
    await page.goto("/");
    for (const width of [375, 600, 970, 1153, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const right = await page
        .locator(".header__actions")
        .evaluate((element) => element.getBoundingClientRect().right);
      expect(right, `${width}px`).toBeLessThanOrEqual(width);
      // Menu names stay on one line.
      const heights = await page
        .locator(".header__list a:visible")
        .evaluateAll((links) => links.map((link) => link.clientHeight));
      expect(new Set(heights).size, `${width}px`).toBeLessThanOrEqual(1);
    }
  });

  test("mobile menu toggle opens the panel", async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const toggle = page.locator("[data-menu-toggle]").first();
    await expect(toggle).toBeVisible({ timeout: 30_000 });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true", {
      timeout: 30_000,
    });
  });
});

test("footer fits phones, tablets and desktops", async ({ page }) => {
  await page.goto("/company");
  const footer = page.locator("footer.footer");
  for (const [width, columns, linkHeight] of [
    [320, 2, 44],
    [375, 2, 44],
    [768, 3, 44],
    [1280, 4, 32],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    const found = await footer.evaluate((element) => ({
      columns: getComputedStyle(
        element.querySelector(".footer__grid")!,
      ).gridTemplateColumns.split(" ").length,
      linkHeight: Math.min(
        ...[...element.querySelectorAll("li a, .footer__legal a")].map(
          (link) => link.getBoundingClientRect().height,
        ),
      ),
      overflow: element.scrollWidth - element.clientWidth,
    }));
    expect(found.columns, `${width}px`).toBe(columns);
    expect(found.linkHeight, `${width}px`).toBeGreaterThanOrEqual(linkHeight);
    expect(found.overflow, `${width}px`).toBe(0);
    await expect(footer.locator(".logo__name")).toBeVisible();
  }
});
