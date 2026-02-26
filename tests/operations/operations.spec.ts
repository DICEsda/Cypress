import { test, expect } from '@playwright/test';

/**
 * Operations Section Tests
 *
 * Covers:
 * - Routes              /app/operation-management/routes
 * - Route Schemes       /app/operation-management/route-schemes
 * - Pickup History      /app/operation-management/pickup-history
 * - Weight Control      /app/operation-management/weight-control/need-approval
 *
 * All selectors verified against live staging DOM (2026-02-17).
 *
 * Migrated from: cypress/e2e/operations/operations.cy.ts
 */
test.describe('Operations', () => {
  // Auth handled by storageState — no loginAsAdmin() needed

  test.describe('Routes (Kaikki reitit)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/operation-management/routes');
      await expect(page).toHaveURL(/\/app\/operation-management\/routes/);
    });

    test('should load the routes page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the standard toolbar', async ({ page }) => {
      // Date range filter - 7 days default for routes
      await expect(page.getByRole('button', { name: 'Viimeiset 7 päivää' })).toBeVisible();

      // Search input
      await expect(page.locator('input[placeholder="Hae"]')).toBeVisible();

      // Address search
      await expect(page.locator('input[placeholder="Osoitetiedot"]')).toBeVisible();

      // Reset all
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();

      // Action dropdown
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should display route table column headers', async ({ page }) => {
      const columnHeaders = page.locator('[role="columnheader"]');
      const count = await columnHeaders.count();
      expect(count).toBeGreaterThanOrEqual(4);
      await expect(page.locator('[role="columnheader"]').filter({ hasText: 'Tila' })).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Jätejae' })
      ).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Reittisuunnitelma' })
      ).toBeVisible();
    });

    test('should show additional route columns', async ({ page }) => {
      await expect(page.getByText('Reitin tunniste')).toBeVisible();
      await expect(page.getByText('Suunnitellut ajoneuvot')).toBeVisible();
      await expect(page.getByText('Suunniteltu kuljettaja')).toBeVisible();
    });

    test('should show empty state', async ({ page }) => {
      await expect(page.getByText('Ei löydetty tietoja')).toBeVisible();
    });

    test('should have reset all button disabled by default', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeDisabled();
    });
  });

  test.describe('Route Schemes (Kaikki reittisuunnitelmat)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/operation-management/route-schemes');
      await expect(page).toHaveURL(/\/app\/operation-management\/route-schemes/);
    });

    test('should load the route schemes page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display toolbar elements', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should show empty state', async ({ page }) => {
      await expect(page.getByText('Ei löydetty tietoja')).toBeVisible();
    });
  });

  test.describe('Pickup History (Keräyshistoria)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/operation-management/pickup-history');
      await expect(page).toHaveURL(/\/app\/operation-management\/pickup-history/);
    });

    test('should load the pickup history page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display toolbar elements', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should show empty state', async ({ page }) => {
      await expect(page.getByText('Ei löydetty tietoja')).toBeVisible();
    });
  });

  test.describe('Weight Control (Painonvalvonta)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/operation-management/weight-control/need-approval');
      await expect(page).toHaveURL(/\/app\/operation-management\/weight-control/);
    });

    test('should load the weight control page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display toolbar elements', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });
  });
});
