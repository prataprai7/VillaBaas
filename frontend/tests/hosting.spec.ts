import { expect, Page, test } from "@playwright/test";
import { addDays, todayInNepal, weekday } from "../lib/dates";
import { PASSWORD, signUp, uniqueEmail } from "./helpers";

/**
 * The team invites a host, the host sets a price and blocks a night, a guest
 * asks for a stay and the host answers. Needs a team account in the test
 * database: TEAM_EMAIL and TEAM_PASSWORD.
 */
const TEAM = { email: process.env.TEAM_EMAIL, password: process.env.TEAM_PASSWORD };
const VILLA = "lavanya-villa";
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8089";

async function logIn(page: Page, email: string, password: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

const showNight = async (page: Page, night: string) => {
  const day = page.locator(`button[data-night="${night}"]`);
  for (let i = 0; i < 11 && !(await day.isVisible()); i++) await page.getByRole("button", { name: "Later months" }).click();
  return day;
};

test("the host pages ask a visitor to log in, and explain when there is no villa", async ({ page }) => {
  await page.goto("/host/calendar");
  await expect(page).toHaveURL(/\/login\?next=%2Fhost%2Fcalendar/);
  await page.getByRole("link", { name: "Create an account" }).first().click();
  await signUp(page);
  await expect(page.getByRole("heading", { name: "No villa here yet" })).toBeVisible();
});

test("from invitation to answered requests", async ({ browser, page: team, request }) => {
  test.skip(!TEAM.email || !TEAM.password, "needs TEAM_EMAIL and TEAM_PASSWORD");
  test.setTimeout(90_000);
  const villa = (await (await request.get(`${API}/api/v1/villas/slug/${VILLA}`)).json()).data;
  const hostEmail = uniqueEmail();
  // The first free week that is far enough away for a refund. The villa has no
  // price for Fridays and Saturdays, so it starts on a Sunday.
  const today = todayInNepal();
  const from = addDays(today, 35 - weekday(today));
  const taken: string[] = (await (await request.get(`${API}/api/v1/villas/${villa._id}/taken-nights?from=${from}&to=${addDays(from, 300)}`)).json()).data;
  let start = from;
  while (taken.some((day) => day >= start && day < addDays(start, 7))) start = addDays(start, 7);
  const night = (n: number) => addDays(start, n);

  await logIn(team, TEAM.email!, TEAM.password!, `/admin/villas/${villa._id}/edit`);
  const change = team.getByRole("button", { name: "Change", exact: true });
  await expect(team.getByRole("heading", { name: "Host", exact: true })).toBeVisible();
  if (await change.isVisible()) await change.click();
  await team.getByLabel("First and last name").fill("Sita Gurung");
  await team.getByLabel("Email").fill(hostEmail);
  await team.getByLabel("Phone, shown").fill("+977 9800000000");
  await team.getByRole("button", { name: /Invite the host|Save host/ }).click();
  const link = await team.getByLabel("Link for the host").inputValue();
  await expect(team.getByText("Invited")).toBeVisible();

  const host = await (await browser.newContext()).newPage();
  await host.goto(link);
  await expect(host.getByRole("heading", { name: "Welcome to VillaKhoj" })).toBeVisible();
  await host.getByLabel("New password", { exact: true }).fill(PASSWORD);
  await host.getByRole("button", { name: "Save password" }).click();
  await host.getByRole("link", { name: "Log in" }).last().click();
  await host.getByLabel("Email").fill(hostEmail);
  await host.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await host.getByRole("button", { name: "Log in" }).click();
  await expect(host.getByRole("heading", { name: "Today" })).toBeVisible();

  // Another price for one night, and a night that is not for guests.
  await host.getByRole("link", { name: "Calendar and prices" }).click();
  await expect(host.getByRole("heading", { name: "Calendar and prices" })).toBeVisible();
  await (await showNight(host, night(0))).click();
  await host.getByLabel(/^Price a night, for/).fill("41,000");
  await expect(host.getByText("NPR 36,900")).toBeVisible();
  await host.getByRole("button", { name: "Save", exact: true }).click();
  await expect(host.getByText("Saved.")).toBeVisible();
  await expect(host.locator(`button[data-night="${night(0)}"]`)).toHaveAccessibleName(/NPR 41,000/);
  await (await showNight(host, night(4))).click();
  await host.getByRole("radio", { name: "Blocked" }).check();
  await host.getByRole("button", { name: "Save", exact: true }).click();
  await expect(host.locator(`button[data-night="${night(4)}"]`)).toHaveAccessibleName(/Blocked/);

  // Two guests ask. The first one sees the new price.
  const ask = async (checkIn: string, checkOut: string, name: string) => {
    const guest = await (await browser.newContext()).newPage();
    await guest.goto(`/signup?next=${encodeURIComponent(`/villas/${VILLA}/book?checkIn=${checkIn}&checkOut=${checkOut}&guests=2`)}`);
    await signUp(guest);
    await expect(guest).toHaveURL(/\/book\?/);
    await guest.getByLabel("Full name").fill(name);
    await guest.getByLabel("Phone number").fill("+977 9811111111");
    return guest;
  };
  const maya = await ask(night(0), night(1), "Maya Lama");
  await expect(maya.getByText("NPR 41,000").first()).toBeVisible();
  await maya.getByRole("button", { name: /Send request/ }).click();
  await expect(maya).toHaveURL(/\/trips\/[a-f0-9]{24}/);
  const bibek = await ask(night(2), night(3), "Bibek Thapa");
  await bibek.getByRole("button", { name: /Send request/ }).click();
  await expect(bibek).toHaveURL(/\/trips\/[a-f0-9]{24}/);

  await host.goto("/host");
  await host.getByRole("link", { name: "Answer Maya Lama" }).click();
  await expect(host.getByText("You see the phone number when you say yes")).toBeVisible();
  await host.getByRole("button", { name: "Accept" }).click();
  await expect(host.getByText(/Waiting for payment until/)).toBeVisible();
  await expect(host.getByRole("link", { name: "Call +977 9811111111" })).toBeVisible();
  await maya.reload();
  await expect(maya.getByRole("heading", { name: "Pay to book the villa" })).toBeVisible();

  await host.getByRole("link", { name: /^Bibek Thapa/ }).first().click();
  await host.getByRole("button", { name: "Decline" }).click();
  await host.getByRole("button", { name: "Decline this request" }).click();
  await expect(host.getByText("You said no")).toBeVisible();
  await bibek.reload();
  await expect(bibek.getByRole("heading", { name: "Not free on those dates" })).toBeVisible();

  // The nights the host just said no to are one press from being blocked.
  await host.getByRole("link", { name: "Block these nights" }).click();
  await expect(host.getByRole("heading", { name: "Calendar and prices" })).toBeVisible();
  await expect(await showNight(host, night(2))).toHaveAttribute("aria-pressed", "true");
});
