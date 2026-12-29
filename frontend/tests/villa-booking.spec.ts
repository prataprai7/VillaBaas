import { test, expect, Page } from "@playwright/test";
import { signUpAndLogIn, stayFromTomorrow } from "./helpers";

const { checkIn, checkOut } = stayFromTomorrow(4);

/** From a villa page, through making an account, to the booking page. */
async function openBooking(page: Page) {
  await page.goto(`/villas/marsierra-villa?checkIn=${checkIn}&checkOut=${checkOut}&guests=2`);
  await page.locator(".vk-book-card").getByRole("link", { name: "Book these dates" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByRole("link", { name: "Register" }).first().click();
  await signUpAndLogIn(page);
  await expect(page).toHaveURL(new RegExp(`/dashboard/villas/[a-f0-9]{24}/book\\?checkIn=${checkIn}`));
  await expect(page.getByRole("heading", { name: "Confirm Booking" })).toBeVisible();
}

test.describe("Booking from a villa page", () => {
  test("keeps the chosen stay through log in and reaches the payment page", async ({ page }) => {
    await openBooking(page);
    await expect(page.getByText("NPR 100,000").first()).toBeVisible();

    await page.getByText("I agree to the house rules and cancellation policy").click();
    await page.getByRole("button", { name: "Proceed to Payment" }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/bookings/payment\\?villaId=.+checkIn=${checkIn}.+checkOut=${checkOut}`));
    await expect(page.getByText("NPR 100,000").first()).toBeVisible();
  });

  test("asks to agree to the house rules first", async ({ page }) => {
    await openBooking(page);
    await page.getByRole("button", { name: "Proceed to Payment" }).click();
    await expect(page.getByText("Please agree to the house rules to continue")).toBeVisible();
  });
});
