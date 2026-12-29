import { expect, Page } from "@playwright/test";
import { addDays, todayInNepal } from "../lib/dates";

export const uniqueEmail = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
export const PASSWORD = "Password123";

/** Creates an account from the sign up page that is open. That logs in too. */
export async function signUp(page: Page, email = uniqueEmail()) {
  await expect(page).toHaveURL(/\/signup/);
  await page.getByLabel("Full name").fill("Test Guest");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
}

/** A stay soon enough to be in the first two months of the calendar. */
export function stayFromTomorrow(nights: number) {
  const checkIn = addDays(todayInNepal(), 1);
  return { checkIn, checkOut: addDays(checkIn, nights) };
}
