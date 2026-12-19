import { expect, test } from "@playwright/test";

const stamp = Date.now();
const password = "password123";

const sellerEmail = `seller.chat.${stamp}@connect.polyu.hk`;
const buyerEmail = `buyer.chat.${stamp}@connect.polyu.hk`;
const title = `Chat test lamp ${stamp}`;

async function register(page: import("@playwright/test").Page, email: string, name: string) {
  await page.goto("/register");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("PolyU email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

test("buyer and seller can chat about a listing, with replies arriving live", async ({
  browser,
}) => {
  const sellerContext = await browser.newContext();
  const buyerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  const buyer = await buyerContext.newPage();

  await register(seller, sellerEmail, "Chat Seller");
  await seller.getByRole("link", { name: "Sell", exact: true }).click();
  await seller.getByLabel("Title").fill(title);
  await seller.getByLabel("Description").fill("Bright desk lamp, works fine, pickup on campus.");
  await seller.getByLabel("Price (HK$)").fill("65");
  await seller.locator('input[name="photo"]').setInputFiles("prisma/demo-photos/desk-lamp.png");
  await expect(seller.getByAltText("Selected photo preview")).toBeVisible();
  await seller.getByRole("button", { name: "Publish" }).click();
  await expect(seller.getByRole("heading", { name: title })).toBeVisible();
  const listingPath = new URL(seller.url()).pathname;

  await register(buyer, buyerEmail, "Chat Buyer");
  await buyer.goto(listingPath);
  await buyer.getByRole("button", { name: "Message seller" }).click();
  await expect(buyer).toHaveURL(/\/me\/chats\/[^/]+$/);
  const buyerChatUrl = buyer.url();

  await buyer.getByLabel("Message").fill("Hi, is this lamp still available?");
  await buyer.getByRole("button", { name: "Send" }).click();
  await expect(buyer.getByText("Hi, is this lamp still available?")).toBeVisible();

  await seller.goto("/me/chats");
  await expect(seller.getByText(title)).toBeVisible();
  await seller.getByText(title).click();
  await expect(seller.getByText("Hi, is this lamp still available?")).toBeVisible();

  await seller.getByLabel("Message").fill("Yes, you can pick it up tomorrow.");
  await seller.getByRole("button", { name: "Send" }).click();
  await expect(seller.getByText("Yes, you can pick it up tomorrow.")).toBeVisible();

  await expect(buyer.getByText("Yes, you can pick it up tomorrow.")).toBeVisible({
    timeout: 15_000,
  });

  // Buyer offers, then the seller accepts, completes and rates from the chat.
  await buyer.goto(listingPath);
  await buyer.getByRole("link", { name: "Make an offer" }).click();
  await buyer
    .getByRole("region", { name: "Pick a meeting point for your offer" })
    .click({ position: { x: 130, y: 110 } });
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(Date.now() + 26 * 60 * 60 * 1000);
  const iso = (d: Date) => d.toISOString().slice(0, 16);
  await buyer.getByLabel("From").fill(iso(start));
  await buyer.getByRole("textbox", { name: "To" }).fill(iso(end));
  await buyer.getByRole("button", { name: "Send request" }).click();
  await expect(buyer.getByText("Your offer is pending")).toBeVisible();

  await seller.reload();
  await expect(seller.getByText("pending")).toBeVisible();
  await seller.getByRole("button", { name: "Accept" }).click();
  await expect(seller.getByText("accepted")).toBeVisible();

  await seller.getByRole("button", { name: "Mark completed" }).click();
  await expect(seller.getByText("completed")).toBeVisible();
  await seller.getByLabel("Rating").selectOption("5");
  await seller.getByRole("button", { name: "Rate" }).click();
  await expect(seller.getByText("You already rated this deal.")).toBeVisible();

  await buyer.goto(buyerChatUrl);
  await expect(buyer.getByText("completed")).toBeVisible();
  await buyer.getByLabel("Rating").selectOption("5");
  await buyer.getByRole("button", { name: "Rate" }).click();
  await expect(buyer.getByText("You already rated this deal.")).toBeVisible();

  await sellerContext.close();
  await buyerContext.close();
});
