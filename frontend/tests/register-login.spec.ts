import { test, expect, Page } from "@playwright/test";
import { PASSWORD, signUp, uniqueEmail } from "./helpers";

const account = (page: Page) => page.getByRole("button", { name: "Your account" });
const password = (page: Page) => page.getByLabel("Password", { exact: true });

async function logIn(page: Page, email: string, keep = false) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await password(page).fill(PASSWORD);
  if (keep) await page.getByLabel("Keep me logged in").check();
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/trips$/);
  await expect(account(page)).toBeVisible();
}

const loginLasts = async (page: Page) =>
  (await page.context().cookies()).find((cookie) => cookie.name === "villabaas_token")!.expires;

test("a new account is logged in at once, and the form is not shown again", async ({ page }) => {
  await page.goto("/signup");
  await signUp(page);
  await expect(page).toHaveURL(/\/trips$/);
  await expect(account(page)).toHaveText("TG");
  await page.goto("/login?next=%2Fvillas");
  await expect(page).toHaveURL(/\/villas$/);
});

test("logs in until the browser closes, or longer when asked", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/signup");
  await signUp(page, email);
  await expect(page).toHaveURL(/\/trips$/);

  await page.context().clearCookies();
  await logIn(page, email);
  expect(await loginLasts(page)).toBe(-1);

  await page.context().clearCookies();
  await logIn(page, email, true);
  expect(await loginLasts(page)).toBeGreaterThan(Date.now() / 1000 + 29 * 86400);
});

test("a login that is too old gets the form, not a circle of pages", async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: "villabaas_token", value: "old", url: baseURL! }]);
  await page.goto("/trips");
  await expect(page).toHaveURL(/\/login\?next=%2Ftrips$/);
  await expect(page.getByText("Log in to see your trips.")).toBeVisible();
});

test("a wrong password keeps the email and says what to do", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("doesnotexist@example.com");
  await password(page).fill("Wrong1");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("don’t match");
  await expect(page.getByLabel("Email")).toHaveValue("doesnotexist@example.com");
});

test("sign up says what is wrong beside each field", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").focus();
  await page.getByLabel("Full name").focus();
  await expect(page.getByText("Enter your email.")).toBeHidden(); // passing by an empty field is fine

  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your full name.")).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeFocused();

  await page.getByLabel("Email").fill("not-an-email");
  await password(page).fill("abcdefgh");
  await expect(page.getByText("Check your email.")).toBeVisible();
  await expect(page.locator(".vk-auth-met")).toHaveText(["Done: 8 characters"]);
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password(page)).toHaveAttribute("type", "text");
});

test("an email that has an account can't get a second one", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/signup");
  await signUp(page, email);
  await expect(page).toHaveURL(/\/trips$/);
  await page.context().clearCookies();
  await page.goto("/signup");
  await signUp(page, email.toUpperCase());
  await expect(page.getByText("This email already has an account.")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeFocused();
});

test("asking for a reset link, and using an old one", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password/); // the page before has an email field too
  await page.getByLabel("Email").fill("doesnotexist@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeFocused();

  await page.goto("/reset-password/old-link");
  await page.getByLabel("New password").fill("NewPassword1");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("This link no longer works.")).toBeVisible();
  await page.getByRole("link", { name: "Send me a new link" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
});

test("the terms open beside the form", async ({ page, context }) => {
  await page.goto("/signup");
  const opened = context.waitForEvent("page");
  await page.getByRole("main").getByRole("link", { name: "terms" }).click();
  await expect((await opened).getByRole("heading", { name: "Terms", level: 1 })).toBeVisible();
});
