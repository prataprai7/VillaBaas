import { expect, Page, test } from "@playwright/test";
import { logIn, signUp, TEAM } from "./helpers";

/** A real photo made in the browser, so that shrinking it is tested too. */
async function makePhotos(page: Page, count: number) {
  const pictures = await page.evaluate(
    (n) =>
      Array.from({ length: n }, (_, i) => {
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [2400, 1800];
        const pen = canvas.getContext("2d")!;
        pen.fillStyle = `hsl(${i * 60} 40% 60%)`;
        pen.fillRect(0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg").split(",")[1];
      }),
    count
  );
  return pictures.map((data, i) => ({ name: `photo-${i + 1}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(data, "base64") }));
}

const saved = (page: Page) => expect(page.getByText("Everything is saved")).toBeVisible({ timeout: 10_000 });

test("the calculator takes the fee off", async ({ page }) => {
  await page.goto("/list-your-villa");
  await expect(page.getByText("NPR 144,000")).toBeVisible();
  await page.getByLabel("Your price a night").fill("30000");
  await page.getByLabel("Nights booked a month").fill("10");
  await expect(page.getByText("NPR 270,000")).toBeVisible();
  await expect(page.getByText("−NPR 30,000")).toBeVisible();
});

test("from adding a villa to changing it on the site", async ({ browser, page: host }) => {
  test.skip(!TEAM.email || !TEAM.password, "needs TEAM_EMAIL and TEAM_PASSWORD");
  test.setTimeout(120_000);
  const name = `Test Villa ${Date.now()}`;

  await host.goto("/list-your-villa");
  await host.getByRole("link", { name: "List your villa" }).first().click();
  await expect(host.getByText("Log in to add your villa.")).toBeVisible();
  await host.getByRole("link", { name: "Create an account" }).first().click();
  await signUp(host);
  await expect(host.getByRole("heading", { name: "Add your villa" })).toBeVisible();

  // Sending too early shows what is missing.
  await host.getByRole("button", { name: "Send for checking" }).click();
  await expect(host.getByText("Add at least 5 photos.")).toBeVisible();
  await expect(host.getByText("Enter the name of the villa.")).toBeVisible();

  // What is typed is kept, without pressing anything.
  await host.getByLabel("Name of the villa").fill(name);
  await saved(host);
  await expect(host).toHaveURL(/id=[a-f0-9]{24}/);
  await host.reload();
  await expect(host.getByLabel("Name of the villa")).toHaveValue(name);

  await host.getByLabel("Add photos").setInputFiles(await makePhotos(host, 5));
  await expect(host.getByRole("button", { name: "Remove photo 5" })).toBeVisible({ timeout: 20_000 });
  await host.getByRole("button", { name: "Make photo 3 the cover" }).click();
  await host.getByLabel("Add photos").setInputFiles({ name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(host.getByText("notes.jpg can’t be opened. Try a JPG or PNG.")).toBeVisible();

  await host.getByLabel("Place", { exact: true }).selectOption("Another place");
  await host.getByLabel("Area").fill("Bandipur");
  await host.getByLabel("Exact address").fill("Ward 4, Bandipur Bazaar");
  await host.getByLabel("What it’s like to stay there").fill("Quiet mornings above the clouds, with a long table in the garden.");
  for (const [what, count] of [["Guests", 6], ["Bedrooms", 3], ["Beds", 4], ["Bathrooms", 2]] as const) {
    for (let i = 0; i < count; i++) await host.getByRole("button", { name: `More: ${what}`, exact: true }).click();
  }
  await host.getByRole("checkbox", { name: "Garden" }).check();
  await host.getByRole("checkbox", { name: "Mountain view" }).check();
  await host.getByLabel("Price a night").fill("18,000");
  await host.getByRole("switch", { name: "Pets can stay" }).check();
  await host.getByLabel("Other rules").fill("Quiet after 10 PM");
  await host.getByRole("radio", { name: "Half the price" }).check();
  await host.getByRole("radio", { name: "Full refund until 7 days before" }).check();
  await host.getByLabel("Phone number").fill("+977 9812345678");
  await expect(host.getByRole("heading", { name: "Ready to send" })).toBeVisible();
  await host.getByRole("button", { name: "Send for checking" }).click();
  await expect(host.getByRole("heading", { name: `We’re checking ${name}` })).toBeVisible();

  // The team wants something changed first.
  const team = await (await browser.newContext()).newPage();
  await logIn(team, TEAM.email!, TEAM.password!, "/admin/listings");
  const item = team.getByRole("listitem").filter({ hasText: name });
  await expect(item.getByText("Ward 4, Bandipur Bazaar")).toBeVisible();
  await item.getByRole("button", { name: "Ask for changes" }).click();
  await item.getByLabel(/What should the host change/).fill("Please add the town to the address.");
  await item.getByRole("button", { name: "Send to the host" }).click();
  await expect(team.getByText(`${name} went back to the host.`)).toBeVisible();

  await host.reload();
  await expect(host.getByText("Please add the town to the address.")).toBeVisible();
  await host.getByLabel("Exact address").fill("Ward 4, Bandipur Bazaar, Tanahun");
  await host.getByRole("button", { name: "Send for checking" }).click();
  await expect(host.getByRole("heading", { name: `We’re checking ${name}` })).toBeVisible();

  await team.reload();
  await expect(item.getByText("Ward 4, Bandipur Bazaar, Tanahun")).toBeVisible();
  await item.getByRole("button", { name: "Put it on the site" }).click();
  await item.getByRole("button", { name: "Yes, put it on the site" }).click();
  await expect(team.getByText(`${name} is on the site.`)).toBeVisible();

  // The host pages are open now, and changes show up for guests.
  await host.goto("/host/villa");
  await expect(host.getByRole("heading", { name: "Your villa", exact: true })).toBeVisible();
  await host.getByRole("checkbox", { name: "Fire pit" }).check();
  await host.getByRole("button", { name: "Save changes" }).first().click();
  await expect(host.getByText("Saved. Guests see it now.")).toBeVisible();
  await host.getByRole("link", { name: "Open the page" }).click();
  await expect(host.getByRole("heading", { name })).toBeVisible();
  await expect(host.getByText("Fire pit")).toBeVisible();
  await expect(host.getByText("Pets can stay")).toBeVisible();
  await expect(host.getByText("Bandipur Bazaar")).toHaveCount(0); // only for guests who booked

  await host.goto("/host/earnings");
  await expect(host.getByRole("heading", { name: "Nothing earned yet" })).toBeVisible();
});
