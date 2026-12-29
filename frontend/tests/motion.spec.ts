import { test, expect } from "@playwright/test";

const waiting = "[data-motion='wait']";

test("parts below the screen come in on scrolling, and all of them do", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(waiting).first()).toBeAttached();
  await page.locator("#how").scrollIntoViewIfNeeded();
  await expect(page.locator("#how h2")).toHaveCSS("opacity", "1");
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 60));
    }
  });
  await expect(page.locator(waiting)).toHaveCount(0);
});

test.describe("with less movement asked for", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing is hidden or moved", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#how li").first()).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-motion]")).toHaveCount(0);
  });
});
