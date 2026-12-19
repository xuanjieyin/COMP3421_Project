import { expect, test } from "@playwright/test";

const stamp = Date.now();

test("managing meetup locations while listing keeps the draft and shows the map", async ({
  page,
}) => {
  await page.goto("/register");
  await page.getByLabel("Your name").fill("Spots Seller");
  await page.getByLabel("PolyU email").fill(`seller.spots.${stamp}@connect.polyu.hk`);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

  await page.goto("/listings/new");
  await page.getByLabel("Title").fill("Draft desk chair");
  await page.getByLabel("Description").fill("Comfortable chair for a hall room, pickup on campus.");

  await page.getByRole("button", { name: "Manage locations" }).click();
  await expect(page).toHaveURL(/\/listings\/new$/);
  await expect(page.getByLabel("Title")).toHaveValue("Draft desk chair");

  const map = page.getByRole("region", { name: "Map for adding preferred meetup locations" });
  await map.click({ position: { x: 130, y: 110 } });
  await page.getByLabel("Name this location").fill("Library entrance");
  await page.getByRole("button", { name: "Add spot" }).click();

  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Draft desk chair");
  await expect(page.getByRole("region", { name: "Your preferred meetup locations" })).toBeVisible();
  await expect(page.getByText("1. Library entrance")).toBeVisible();
});
