import { expect, test } from "@playwright/test";

const stamp = Date.now();
const password = "password123";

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

async function createListing(page: import("@playwright/test").Page, title: string) {
  await page.goto("/listings/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Description").fill("Old chair, pickup on campus, cash only.");
  await page.getByLabel("Price (HK$)").fill("45");
  await page.locator('input[name="photo"]').setInputFiles("prisma/demo-photos/desk-lamp.png");
  await expect(page.getByAltText("Selected photo preview")).toBeVisible();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  return new URL(page.url()).pathname;
}

test("a reporter and a moderator can reply on the report thread and the reporter is notified", async ({
  browser,
}) => {
  const sellerContext = await browser.newContext();
  const buyerContext = await browser.newContext();
  const modContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  const buyer = await buyerContext.newPage();
  const mod = await modContext.newPage();

  const title = `Thread test chair ${stamp}`;
  const reason = `Scam listing ${stamp}`;
  const buyerReply = `Any update on this ${stamp}?`;
  const modReply = `We are looking into it ${stamp}`;

  await register(seller, `seller.mod.${stamp}@connect.polyu.hk`, "Mod Seller");
  const listingPath = await createListing(seller, title);

  await register(buyer, `buyer.mod.${stamp}@connect.polyu.hk`, "Mod Buyer");
  await buyer.goto(listingPath);
  await buyer.locator("summary", { hasText: "Report this listing" }).click();
  await buyer.locator("details[open]").getByLabel("What is wrong?").fill(reason);
  await buyer.locator("details[open]").getByRole("button", { name: "Send report" }).click();
  await buyer.getByRole("link", { name: "View report" }).click();
  await expect(buyer).toHaveURL(/\/reports\/[^/]+$/);

  await buyer.getByLabel("Reply").fill(buyerReply);
  await buyer.getByRole("button", { name: "Reply" }).click();
  await expect(buyer.getByText(buyerReply)).toBeVisible();

  await signIn(mod, "moderator@connect.polyu.hk");
  await mod.goto("/mod");
  const reportItem = mod.locator("li", { hasText: reason });
  await reportItem.getByRole("link", { name: "Open report thread" }).click();
  await expect(mod).toHaveURL(/\/reports\/[^/]+$/);
  await mod.getByLabel("Reply").fill(modReply);
  await mod.getByRole("button", { name: "Reply" }).click();
  await expect(mod.getByText(modReply)).toBeVisible();

  await expect(buyer.getByText(modReply)).toBeVisible({ timeout: 15_000 });
  await buyer.goto("/notifications");
  await expect(buyer.getByText(/A moderator replied to your report/)).toBeVisible();

  await mod.getByLabel(/Reason/).fill("Repeated scam listings");
  await mod.getByRole("button", { name: "Remove listing" }).click();
  await expect(mod.getByText("ACTIONED")).toBeVisible();

  await buyer.goto("/notifications");
  await expect(buyer.getByText(/A moderator removed the listing/)).toBeVisible();

  await seller.goto("/notifications");
  await expect(seller.getByText(/A moderator removed your listing/)).toBeVisible();

  await sellerContext.close();
  await buyerContext.close();
  await modContext.close();
});

test("a moderator removes a listing while browsing and cannot buy or sell", async ({ browser }) => {
  const sellerContext = await browser.newContext();
  const modContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  const mod = await modContext.newPage();

  const title = `Browse mod chair ${stamp}`;
  await register(seller, `seller.browse.${stamp}@connect.polyu.hk`, "Browse Seller");
  const listingPath = await createListing(seller, title);

  await signIn(mod, "moderator@connect.polyu.hk");
  await expect(mod.getByRole("link", { name: "Sell", exact: true })).toHaveCount(0);

  await mod.goto(listingPath);
  const removed = mod.waitForResponse(
    (res) => res.url().includes("/api/mod/listings/") && res.request().method() === "PATCH",
  );
  await mod.getByLabel(/Reason/).fill("Prohibited item");
  await mod.getByRole("button", { name: "Remove listing" }).click();
  await removed;
  await expect(mod.getByRole("button", { name: "Remove listing" })).toHaveCount(0);

  await seller.goto("/notifications");
  await expect(seller.getByText(/A moderator removed your listing/)).toBeVisible();
  await expect(seller.getByText(/Prohibited item/)).toBeVisible();

  await mod.goto("/listings/new");
  await expect(mod).toHaveURL(/\/mod$/);

  await sellerContext.close();
  await modContext.close();
});
