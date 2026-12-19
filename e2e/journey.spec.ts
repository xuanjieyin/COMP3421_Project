import { expect, test } from "@playwright/test";

// Full journey: publish, offer, accept, complete, rate.
// Uses a fresh email each run, so it can be repeated on the same database.

const stamp = Date.now();
const password = "password123";

const sellerEmail = `seller.journey.${stamp}@connect.polyu.hk`;
const buyerEmail = `buyer.journey.${stamp}@connect.polyu.hk`;
const title = `Test kettle ${stamp}`;

async function register(page: import("@playwright/test").Page, email: string, name: string) {
  await page.goto("/register");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("PolyU email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

async function sendOffer(page: import("@playwright/test").Page, listingPath: string) {
  await page.goto(listingPath);
  await page.getByRole("link", { name: "Make an offer" }).click();

  // the meeting point has no default
  await page
    .getByRole("region", { name: "Pick a meeting point for your offer" })
    .click({ position: { x: 130, y: 110 } });
  await expect(page.getByText("Your meeting point:")).toBeVisible();

  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(Date.now() + 26 * 60 * 60 * 1000);
  const iso = (d: Date) => d.toISOString().slice(0, 16);
  await page.getByLabel("From").fill(iso(start));
  await page.getByRole("textbox", { name: "To" }).fill(iso(end));
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Your offer is pending")).toBeVisible();
}

test("a student can sell, another can offer, and rating unlocks after completion", async ({ browser }) => {
  const sellerContext = await browser.newContext();
  const buyerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  const buyer = await buyerContext.newPage();

  // 1. seller publishes
  await register(seller, sellerEmail, "Journey Seller");
  await seller.getByRole("link", { name: "Sell", exact: true }).click();
  await seller.getByLabel("Title").fill(title);
  await seller.getByLabel("Description").fill("Barely used, works fine, pickup on campus.");
  await seller.getByLabel("Price (HK$)").fill("88");
  await seller.locator('input[name="photo"]').setInputFiles("prisma/demo-photos/kettle.png");
  await expect(seller.getByAltText("Selected photo preview")).toBeVisible();
  await seller.getByRole("button", { name: "Publish" }).click();
  await expect(seller.getByRole("heading", { name: title })).toBeVisible();
  const listingPath = new URL(seller.url()).pathname;

  // 2. buyer registers and offers
  await register(buyer, buyerEmail, "Journey Buyer");
  await sendOffer(buyer, listingPath);

  // 3. seller accepts, then completes
  await seller.goto(listingPath);
  await expect(seller.getByText("1 pending")).toBeVisible();
  await seller.getByRole("button", { name: "Accept" }).click();
  await expect(seller).toHaveURL(/\/me\/chats\/[^/]+$/);
  await seller.goto(listingPath);
  await expect(seller.getByText("Accepted — Journey Buyer")).toBeVisible();

  await seller.getByRole("button", { name: "Mark completed" }).click();
  await expect(seller.getByText(/^Accepted — /)).toHaveCount(0);

  // 4. only now can the buyer rate
  await buyer.goto(listingPath);
  await expect(buyer.getByText("Deal completed")).toBeVisible();
  await buyer.goto("/me/deals");
  await expect(buyer.getByText("completed")).toBeVisible();
  await buyer.getByLabel("Rating").selectOption("5");
  await buyer.getByRole("button", { name: "Rate" }).click();
  await expect(buyer.getByText("You already rated this deal.")).toBeVisible();

  // 5. the score shows on the listing
  await buyer.goto(listingPath);
  await expect(buyer.getByText(/5\.0 from 1 rating/)).toBeVisible();

  await seller.goto(listingPath);
  await expect(seller.getByRole("link", { name: "Edit this listing" })).toHaveCount(0);
  const listingId = listingPath.split("/").pop();
  const editRes = await seller.request.patch(`/api/listings/${listingId}`, {
    data: { title: "Changed after sale" },
  });
  expect(editRes.status()).toBe(409);
  const deleteRes = await seller.request.delete(`/api/listings/${listingId}`);
  expect(deleteRes.status()).toBe(409);

  // 6. the seller can also rate the buyer
  await seller.goto("/me/deals");
  await seller.getByLabel("Rating").selectOption("4");
  await seller.getByRole("button", { name: "Rate" }).click();
  await expect(seller.getByText("You already rated this deal.")).toBeVisible();

  await sellerContext.close();
  await buyerContext.close();
});
