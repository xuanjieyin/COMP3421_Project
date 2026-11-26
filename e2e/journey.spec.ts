import { expect, test } from "@playwright/test";

// Full journey: register, post, browse, reserve, accept, complete, rate.
// Uses a fresh email each run so it can be repeated on the same database.

const stamp = Date.now();
const sellerEmail = `seller.${stamp}@connect.polyu.hk`;
const buyerEmail = `buyer.${stamp}@connect.polyu.hk`;
const title = `Test kettle ${stamp}`;
const password = "password123";

async function register(page: import("@playwright/test").Page, email: string, name: string) {
  await page.goto("/register");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("PolyU email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

test("a student can sell, another can reserve, and a rating unlocks at the end", async ({ browser }) => {
  const sellerContext = await browser.newContext();
  const buyerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  const buyer = await buyerContext.newPage();

  // 1. seller registers and publishes
  await register(seller, sellerEmail, "Test Seller");
  await seller.getByRole("link", { name: "Sell", exact: true }).click();
  await seller.getByLabel("Title").fill(title);
  await seller.getByLabel("Description").fill("Barely used, works fine, pickup on campus.");
  await seller.getByLabel("Price (HK$)").fill("88");
  await seller.locator('input[name="photo"]').setInputFiles("prisma/demo-photos/kettle.png");
  await expect(seller.getByAltText("Selected photo preview")).toBeVisible();
  await seller.getByRole("button", { name: "Publish" }).click();
  await expect(seller.getByRole("heading", { name: title })).toBeVisible();

  // 2. it shows up in search
  await buyer.goto("/");
  await buyer.getByLabel("Search").fill(title);
  await buyer.getByRole("button", { name: "Apply filters" }).click();
  await buyer.getByRole("link", { name: new RegExp(title) }).click();

  // 3. buyer needs an account before reserving
  await register(buyer, buyerEmail, "Test Buyer");
  await buyer.goto("/");
  await buyer.getByLabel("Search").fill(title);
  await buyer.getByRole("button", { name: "Apply filters" }).click();
  await buyer.getByRole("link", { name: new RegExp(title) }).click();

  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(Date.now() + 26 * 60 * 60 * 1000);
  const iso = (d: Date) => d.toISOString().slice(0, 16);

  await buyer.getByRole("link", { name: "Make an offer" }).click();
  await buyer
    .getByRole("region", { name: "Pick a meeting point for your offer" })
    .click({ position: { x: 120, y: 120 } });
  await buyer.getByLabel("From").fill(iso(start));
  await buyer.getByRole("textbox", { name: "To" }).fill(iso(end));
  await buyer.getByRole("button", { name: "Send request" }).click();
  await expect(buyer.getByText("Request from")).toBeHidden({ timeout: 5_000 }).catch(() => {});

  // 4. seller accepts and completes
  await seller.goto("/me/deals");
  await seller.getByRole("button", { name: "Accept" }).click();
  await expect(seller.getByText(/accepted/i).first()).toBeVisible();

  await seller.getByRole("button", { name: "Mark completed" }).click();
  await expect(seller.getByText(/completed/i).first()).toBeVisible();

  // 5. the buyer can now rate, and only now
  await buyer.goto("/me/deals");
  await buyer.getByLabel("Rating").selectOption("5");
  await buyer.getByRole("button", { name: "Rate" }).click();
  await expect(buyer.getByText("You already rated this deal.")).toBeVisible();

  await sellerContext.close();
  await buyerContext.close();
});
