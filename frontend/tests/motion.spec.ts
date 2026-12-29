import { test, expect } from "@playwright/test";
import { signUp } from "./helpers";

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
    await expect(page.locator(".vk-curtain")).toBeHidden();
    await page.locator(".vk-card h3 a").first().click();
    await expect(page).toHaveURL(/\/villas\/.+/);
    await expect(page.locator(".vk-shapes")).toHaveCount(0);
  });
});

test("the curtain lifts from the first page of a visit, and only from that one", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".vk-curtain")).toBeAttached();
  await expect(page.locator(".vk-curtain")).toHaveCSS("visibility", "hidden");
  await page.reload();
  await expect(page.locator(".vk-hero")).toBeVisible();
  await expect(page.locator(".vk-curtain")).toHaveCount(0);
});

test("a card grows into its villa page, with grey shapes until the page is there", async ({ page }) => {
  await page.goto("/villas");
  await page.waitForLoadState("networkidle");
  // Holds the next page back, as a slow connection would.
  let letGo = () => {};
  const held = new Promise<void>((done) => (letGo = done));
  await page.route((url) => url.pathname === "/villas/lavanya-villa", async (route) => {
    await held;
    await route.continue();
  });
  const link = page.locator(".vk-card h3 a", { hasText: "Lavanya Villa" });
  await link.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await link.click();
  await expect(page.locator(".vk-shape-gallery img")).toBeVisible();
  letGo();
  await expect(page).toHaveURL(/\/villas\/lavanya-villa/);
  await expect(page.locator(".vk-shapes")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/vk-going/);
  await page.goBack();
  await expect(page.locator(".vk-list")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(before, -1);
});

test("the headline gets smaller while scrolling", async ({ page }) => {
  await page.goto("/villas");
  const width = () => page.locator(".vk-list-band h1").evaluate((title) => title.getBoundingClientRect().width);
  await expect.poll(width).toBeGreaterThan(0);
  const first = await width();
  await page.mouse.wheel(0, 300);
  await expect.poll(width).toBeLessThan(first * 0.9);
});

test("the marker slides to the chosen kind", async ({ page }) => {
  await page.goto("/villas");
  const kind = page.getByRole("button", { name: "Family escapes" });
  await expect(page.locator(".vk-kinds .vk-mark")).toHaveAttribute("data-on", "");
  await kind.click();
  const left = (await kind.boundingBox())!.x;
  await expect.poll(async () => (await page.locator(".vk-kinds .vk-mark").boundingBox())!.x).toBeCloseTo(left, 0);
});

test("a photo stretches past the end, and the mouse can drag to the next", async ({ page }) => {
  await page.goto("/villas/lavanya-villa");
  const strip = page.locator(".vk-gallery-strip");
  const photo = strip.locator("img").first();
  const { x, y, width } = (await strip.boundingBox())!;
  const drag = async (from: number, to: number) => {
    await page.mouse.move(x + from, y + 60);
    await page.mouse.down();
    await page.mouse.move(x + to, y + 60, { steps: 8 });
  };
  await drag(100, width - 100);
  await expect(photo).toHaveAttribute("style", /transform: scale\(1\.\d+/);
  await page.mouse.up();
  await expect(photo).not.toHaveAttribute("style", /transform: scale/);
  await expect(page.locator(".vk-gallery .vk-label")).toContainText("1 of 8");
  await drag(width - 100, width - 400);
  await page.mouse.up();
  await expect(page.locator(".vk-gallery .vk-label")).toContainText("2 of 8");
});

test("fields with a problem shake, again on every try, and the button ends as a tick", async ({ page }) => {
  await page.goto("/signup?next=%2Ftrips");
  const go = page.getByRole("button", { name: "Create account" });
  const shaking = () =>
    page.locator(".vk-auth-box").evaluateAll((boxes) => boxes.filter((box) => box.getAnimations().some((a) => a.id === "vk-shake")).length);
  for (let i = 0; i < 2; i++) {
    await go.click();
    await expect.poll(shaking, { intervals: [30] }).toBe(3);
    await expect.poll(shaking).toBe(0);
  }
  await page.route((url) => url.pathname === "/trips", async (route) => {
    await new Promise((done) => setTimeout(done, 1000));
    await route.continue();
  });
  await signUp(page);
  await expect(page.locator(".vk-auth-go[data-ticked]")).toBeVisible();
  await expect(page).toHaveURL(/\/trips/);
});
