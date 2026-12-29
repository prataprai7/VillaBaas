import { test, expect } from "@playwright/test";
import { stayFromTomorrow } from "./helpers";

// These need the 17 VillaKhoj villas: "npm run seed:test" in the backend.
const cards = "main article";

test("the landing page opens without logging in and searches", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Somewhere closer to extraordinary.");
  await page.getByRole("button", { name: /^Where/ }).click();
  await page.getByRole("radio", { name: /Dhulikhel/ }).or(page.getByRole("button", { name: /^Dhulikhel/ })).first().click();
  await page.getByRole("button", { name: "Search villas" }).click();
  await expect(page).toHaveURL(/\/villas\?place=dhulikhel/);
  await expect(page.locator(cards)).toHaveCount(2);
});

test("the list filters by the address and opens a villa", async ({ page }) => {
  await page.goto("/villas");
  await expect(page.locator(cards)).toHaveCount(17);
  await page.goto("/villas?guests=16");
  await expect(page.locator(cards)).toHaveCount(4);
  await page.getByRole("link", { name: "Sarathi Villa" }).click();
  await expect(page).toHaveURL(/\/villas\/sarathi-villa/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sarathi Villa");
});

test("choosing dates on a villa shows the total", async ({ page }) => {
  await page.goto("/villas/marsierra-villa");
  const { checkIn, checkOut } = stayFromTomorrow(3);
  await page.locator(`[data-day="${checkIn}"]`).click();
  await page.locator(`[data-day="${checkOut}"]`).click();
  await expect(page.locator(".vk-book-sum")).toContainText("NPR 75,000");
});

test("a group with no known price is told so and can't book", async ({ page }) => {
  const { checkIn, checkOut } = stayFromTomorrow(2);
  await page.goto(`/villas/bougainvillea-cottage?checkIn=${checkIn}&checkOut=${checkOut}&guests=4`);
  await expect(page.locator(".vk-book-problem")).toBeVisible();
  await expect(page.getByRole("link", { name: "Book these dates" })).toHaveCount(0);
});

test("language and dark look stay after a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "नेपाली" }).click();
  await expect(page.locator(".vk")).toHaveAttribute("lang", "ne");
  await page.locator(".vk-header .vk-icon-button").first().click();
  await expect(page.locator(".vk")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator(".vk")).toHaveAttribute("lang", "ne");
  await expect(page.locator(".vk")).toHaveAttribute("data-theme", "dark");
});

test("old addresses still work", async ({ page }) => {
  await page.goto("/dashboard/villas");
  await expect(page).toHaveURL(/\/villas$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/3000\/$/);
  expect((await page.goto("/villas/no-such-villa"))?.status()).toBe(404);
});
