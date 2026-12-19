import { expect, test } from "@playwright/test";

// Several buyers can offer on one listing; accepting one declines the rest.

const stamp = Date.now();
const password = "password123";
const title = `Test monitor ${stamp}`;

const sellerEmail = `seller.offers.${stamp}@connect.polyu.hk`;
const firstBuyerEmail = `buyer.one.${stamp}@connect.polyu.hk`;
const secondBuyerEmail = `buyer.two.${stamp}@connect.polyu.hk`;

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
  // The buyer picks any meeting point on the map.
  await page
    .getByRole("region", { name: "Pick a meeting point for your offer" })
    .click({ position: { x: 120, y: 120 } });
  await expect(page.getByText("Your meeting point:")).toBeVisible();
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(Date.now() + 26 * 60 * 60 * 1000);
  const iso = (d: Date) => d.toISOString().slice(0, 16);
  await page.getByLabel("From").fill(iso(start));
  await page.getByRole("textbox", { name: "To" }).fill(iso(end));
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Your offer is pending")).toBeVisible();
}

test("the seller sees every pending offer and accepting one declines the rest", async ({ browser }) => {
  const sellerContext = await browser.newContext();
  const firstBuyerContext = await browser.newContext();
  const secondBuyerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  const firstBuyer = await firstBuyerContext.newPage();
  const secondBuyer = await secondBuyerContext.newPage();

  await register(seller, sellerEmail, "Offers Seller");
  await seller.getByRole("link", { name: "Sell", exact: true }).click();
  await seller.getByLabel("Title").fill(title);
  await seller.getByLabel("Description").fill("Works well, includes the stand, pickup on campus.");
  await seller.getByLabel("Price (HK$)").fill("300");
  await seller.locator('input[name="photo"]').setInputFiles("prisma/demo-photos/macbook-air.png");
  await expect(seller.getByAltText("Selected photo preview")).toBeVisible();
  await seller.getByRole("button", { name: "Publish" }).click();
  await expect(seller.getByRole("heading", { name: title })).toBeVisible();

  const listingPath = new URL(seller.url()).pathname;

  await register(firstBuyer, firstBuyerEmail, "Offers Buyer One");
  await sendOffer(firstBuyer, listingPath);

  await register(secondBuyer, secondBuyerEmail, "Offers Buyer Two");
  await sendOffer(secondBuyer, listingPath);

  // The seller sees both offers with their details.
  await seller.goto(listingPath);
  await expect(seller.getByText("2 pending")).toBeVisible();
  await expect(seller.getByRole("link", { name: "Offers Buyer One" })).toBeVisible();
  await expect(seller.getByRole("link", { name: "Offers Buyer Two" })).toBeVisible();

  // Accept the first buyer's offer; the second is declined automatically.
  const firstOffer = seller
    .locator("li", { hasText: "Offers Buyer One" })
    .getByRole("button", { name: "Accept" });
  await firstOffer.click();
  await expect(seller).toHaveURL(/\/me\/chats\/[^/]+$/);
  await seller.goto(listingPath);
  await expect(seller.getByText("Accepted — Offers Buyer One")).toBeVisible();
  await expect(seller.getByText("0 pending")).toBeVisible();

  await firstBuyer.goto(listingPath);
  await expect(firstBuyer.getByText("Your offer was accepted")).toBeVisible();

  await secondBuyer.goto(listingPath);
  await expect(secondBuyer.getByText("Your offer was declined")).toBeVisible();

  await sellerContext.close();
  await firstBuyerContext.close();
  await secondBuyerContext.close();
});
