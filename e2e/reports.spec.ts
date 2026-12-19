import { expect, test } from "@playwright/test";

const stamp = Date.now();
const password = "password123";

const sellerEmail = `seller.report.${stamp}@connect.polyu.hk`;
const buyerEmail = `buyer.report.${stamp}@connect.polyu.hk`;
const title = `Report test chair ${stamp}`;
const message = `Suspicious message ${stamp}`;

async function register(page: import("@playwright/test").Page, email: string, name: string) {
  await page.goto("/register");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("PolyU email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

async function signIn(page: import("@playwright/test").Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("PolyU email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

test("a message and a user can be reported and a moderator can action them", async ({
  browser,
}) => {
  const sellerContext = await browser.newContext();
  const buyerContext = await browser.newContext();
  const modContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  const buyer = await buyerContext.newPage();
  const mod = await modContext.newPage();

  await register(seller, sellerEmail, "Report Seller");
  await seller.getByRole("link", { name: "Sell", exact: true }).click();
  await seller.getByLabel("Title").fill(title);
  await seller.getByLabel("Description").fill("Old chair, pickup on campus, cash only.");
  await seller.getByLabel("Price (HK$)").fill("45");
  await seller.locator('input[name="photo"]').setInputFiles("prisma/demo-photos/desk-lamp.png");
  await expect(seller.getByAltText("Selected photo preview")).toBeVisible();
  await seller.getByRole("button", { name: "Publish" }).click();
  await expect(seller.getByRole("heading", { name: title })).toBeVisible();
  const listingPath = new URL(seller.url()).pathname;

  await register(buyer, buyerEmail, "Report Buyer");
  await buyer.goto(listingPath);
  await buyer.getByRole("button", { name: "Message seller" }).click();
  await expect(buyer).toHaveURL(/\/me\/chats\/[^/]+$/);
  await buyer.getByLabel("Message").fill("Hello, is this still available?");
  await buyer.getByRole("button", { name: "Send" }).click();

  await seller.goto("/me/chats");
  await seller.getByText(title).click();
  await expect(seller.getByText("Hello, is this still available?")).toBeVisible();
  await seller.getByLabel("Message").fill(message);
  await seller.getByRole("button", { name: "Send" }).click();
  await expect(seller.getByText(message)).toBeVisible();

  await expect(buyer.getByText(message)).toBeVisible({ timeout: 15_000 });
  await buyer.locator("summary", { hasText: /^Report$/ }).click();
  await buyer.locator("details[open]").getByLabel("What is wrong?").fill("Spam message from seller");
  await buyer.locator("details[open]").getByRole("button", { name: "Send report" }).click();
  await expect(buyer.getByText("Thanks — a moderator will review this message.")).toBeVisible();

  await buyer.locator("summary", { hasText: "Report Report Seller" }).click();
  await buyer.locator("details[open]").getByLabel("What is wrong?").fill("This account looks fake");
  await buyer.locator("details[open]").getByRole("button", { name: "Send report" }).click();
  await expect(buyer.getByText("Thanks — a moderator will review this account.")).toBeVisible();

  await signIn(mod, "moderator@connect.polyu.hk");
  await mod.goto("/mod");
  const messageReport = mod.locator("li", { hasText: message });
  await expect(messageReport).toBeVisible();
  await messageReport.getByLabel("Reason").fill("Spam message");
  await messageReport.getByRole("button", { name: "Remove message" }).click();
  await expect(mod.locator("li", { hasText: message })).toHaveCount(0);

  const userReport = mod.locator("li", { hasText: "This account looks fake" });
  await expect(userReport).toBeVisible();
  await userReport.getByLabel("Reason").fill("Fake account");
  await userReport.getByRole("button", { name: "Suspend user" }).click();
  await expect(mod.locator("li", { hasText: "This account looks fake" })).toHaveCount(0);

  await seller.getByLabel("Message").fill("Still here?");
  await seller.getByRole("button", { name: "Send" }).click();
  await expect(seller.getByText("This account is suspended.")).toBeVisible();

  await sellerContext.close();
  await buyerContext.close();
  await modContext.close();
});
