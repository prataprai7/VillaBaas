import { test, expect, Page } from "@playwright/test";
import { addDays, todayInNepal } from "../lib/dates";
import { signUp } from "./helpers";

// Far enough ahead for a full refund.
const checkIn = addDays(todayInNepal(), 40);
const checkOut = addDays(checkIn, 2);

/** From a villa page, through making an account, to the request form. */
async function openRequest(page: Page) {
  await page.goto(`/villas/marsierra-villa?checkIn=${checkIn}&checkOut=${checkOut}&guests=2`);
  await page.locator(".vk-book-card").getByRole("link", { name: "Ask for these dates" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByText("Log in to book Marsierra Villa.")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Create an account" }).click();
  await signUp(page);
  await expect(page).toHaveURL(new RegExp(`/villas/[^/]+/book\\?checkIn=${checkIn}`));
  await expect(page.getByRole("heading", { name: "Review your request" })).toBeVisible();
}

test.describe("Asking for a villa", () => {
  test("keeps the chosen stay through log in, sends the request and cancels it", async ({ page }) => {
    await openRequest(page);
    await expect(page.getByRole("complementary").getByText("NPR 50,000").first()).toBeVisible();
    await page.getByLabel("Phone number").fill("+977 9800000000");
    await page.getByRole("button", { name: "Send request" }).click();

    await expect(page).toHaveURL(/\/trips\/[a-f0-9]{24}$/);
    await expect(page.getByRole("heading", { name: "Request sent" })).toBeVisible();
    await page.goto("/trips");
    await expect(page.getByRole("heading", { name: "Waiting for the host" })).toBeVisible();

    await page.getByRole("link", { name: "See request" }).click();
    await page.getByRole("button", { name: "Cancel request" }).click();
    await page.getByRole("button", { name: "Yes, cancel" }).click();
    await expect(page.getByRole("heading", { name: "You cancelled this stay" })).toBeVisible();
  });

  test("asks for a phone number before sending", async ({ page }) => {
    await openRequest(page);
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByLabel("Phone number")).toBeFocused();
    await expect(page.getByText("Enter a phone number the host can call")).toBeVisible();
    await expect(page.getByLabel("Full name")).toHaveValue("Test Guest");
  });
});

test("My trips asks to log in first and comes back", async ({ page }) => {
  await page.goto("/dashboard/bookings");
  await expect(page).toHaveURL(/\/login\?next=%2Ftrips$/);
});
