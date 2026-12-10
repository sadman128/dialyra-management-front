import { test, expect } from "@playwright/test";

test.describe("Dialyra Management Smoke Suite", () => {
  test("landing page renders hero and navigation", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Stop Fake COD Orders/i })
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("link", { name: /Login page/i })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("login page renders email and password form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Login" })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Login" })).toBeVisible();
  });

  test("register page is reachable from login", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("link", { name: "Registration" })
    ).toBeVisible({ timeout: 15000 });
    await page.getByRole("link", { name: "Registration" }).click();
    await expect(page).toHaveURL(/\/register/);
  });
});
