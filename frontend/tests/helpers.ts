import { expect, Page } from "@playwright/test";
import { addDays, todayInNepal } from "../lib/dates";

/** Creates an account from the log in or sign up page that is open, then logs in. */
export async function signUpAndLogIn(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await expect(page).toHaveURL(/\/signup/);
  await page.fill("#firstName", "Test");
  await page.fill("#lastName", "Guest");
  await page.fill("#email", email);
  await page.fill("#password", "Password123");
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/\/login\?registered=true/);

  await page.fill("#email", email);
  await page.fill("#password", "Password123");
  await page.click('button[type="submit"]');
}

/** A stay soon enough to be in the first two months of the calendar. */
export function stayFromTomorrow(nights: number) {
  const checkIn = addDays(todayInNepal(), 1);
  return { checkIn, checkOut: addDays(checkIn, nights) };
}
