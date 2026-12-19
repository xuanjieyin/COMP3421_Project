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

  await sellerContext.close();
  await buyerContext.close();
});
