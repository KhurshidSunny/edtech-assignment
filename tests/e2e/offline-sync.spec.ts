import { expect, test } from "@playwright/test";

test("offline edit syncs after reconnect", async ({ page, context }) => {
  test.setTimeout(120_000);

  await page.goto("/login");

  await page.fill("#email", "owner@demo.com");
  await page.fill("#password", "demo123");

  await Promise.all([
    page.waitForURL(/\/dashboard/, { timeout: 60_000 }),
    page.getByRole("button", { name: "Sign in" }).click(),
  ]);

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("link", { name: /Welcome to DocSync/i }).click();
  await page.waitForURL(/\/documents\//);

  const editor = page.locator(".tiptap").first();
  await expect(editor).toBeVisible({ timeout: 30_000 });
  await editor.click();

  const marker = `offline-e2e-${Date.now()}`;
  await page.keyboard.type(`${marker} `);

  await context.setOffline(true);
  await page.keyboard.type("offline-addition");

  await context.setOffline(false);

  await expect
    .poll(async () => editor.textContent(), {
      timeout: 30_000,
    })
    .toContain("offline-addition");

  await page.reload();

  const reloadedEditor = page.locator(".tiptap").first();
  await expect(reloadedEditor).toBeVisible({ timeout: 30_000 });
  await expect(reloadedEditor).toContainText(marker);
  await expect(reloadedEditor).toContainText("offline-addition");
});
