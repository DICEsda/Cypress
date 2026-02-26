import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../playwright/.auth/user.json');

setup('authenticate as admin', async ({ page }) => {
  const email = process.env.TEST_ADMIN_EMAIL;
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be set in .env or environment');
  }

  // Navigate to login page
  await page.goto('/');

  // Fill credentials (WasteHero login uses placeholder-based inputs, no data-testid)
  await page.locator('input[placeholder="Username"]').fill(email);
  await page.locator('input[placeholder="Password"]').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();

  // Wait for redirect to app
  await expect(page).toHaveURL(/\/app\//, { timeout: 15_000 });

  // Save authenticated state
  await page.context().storageState({ path: authFile });
});
