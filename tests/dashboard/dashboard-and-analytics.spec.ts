import { test, expect } from '@playwright/test';

/**
 * Dashboard & Analytics Tests
 *
 * Covers:
 * - Dashboard (Metabase embedded overview)
 * - Data Exports page
 * - Classic Exports page
 * - Data Imports page
 *
 * All selectors verified against live staging DOM (2026-02-17).
 *
 * Migrated from: cypress/e2e/dashboard/dashboard-and-analytics.cy.ts
 */
test.describe('Dashboard & Analytics', () => {
  // Auth handled by storageState — no loginAsAdmin() needed

  test.describe('Dashboard Overview', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/dashboard');
      await expect(page).toHaveURL(/\/app\/dashboard/);
    });

    test('should load the dashboard page', async ({ page }) => {
      // Assert - page title visible in header
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the Metabase embedded iframe', async ({ page }) => {
      // Assert - iframe exists and loaded
      await expect(page.locator('iframe')).toBeAttached();
      await expect(page.locator('iframe')).toHaveAttribute('src', /metabase/);
    });

    test('should show the global header elements', async ({ page }) => {
      await expect(page.locator('img[alt="Waste logo icon"]')).toBeVisible();
      await expect(page.locator('button[aria-label="Collapse sidebar"]')).toBeVisible();
      await expect(page.locator('button').filter({ hasText: 'Search...' })).toBeVisible();
    });

    test('should show the sidebar with all main menu items', async ({ page }) => {
      await expect(page.locator('[role="menu"]')).toBeVisible();

      // Verify all 7 main menu items exist
      await expect(page.locator('[data-menu-id*="dashboard"]')).toBeAttached();
      await expect(page.locator('[data-menu-id*="customer_management"]')).toBeAttached();
      await expect(page.locator('[data-menu-id*="tickets"]')).toBeAttached();
      await expect(page.locator('[data-menu-id*="operation_management"]')).toBeAttached();
      await expect(page.locator('[data-menu-id*="fleet_management"]')).toBeAttached();
      await expect(page.locator('[data-menu-id*="asset_management"]')).toBeAttached();
      await expect(page.locator('[data-menu-id*="notifications"]')).toBeAttached();
    });
  });

  test.describe('Data Exports (Analytiikkaviennit)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/analytics/exports');
      await expect(page).toHaveURL(/\/app\/analytics\/exports/);
    });

    test('should load the data exports page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the standard toolbar', async ({ page }) => {
      // Favorites button
      const mainButtons = page.locator('main').locator('button');
      const count = await mainButtons.count();
      expect(count).toBeGreaterThanOrEqual(3);

      // Reset all button
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();

      // Action dropdown
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should display table column headers', async ({ page }) => {
      // Verify key columns are present
      const columnHeaders = page.locator('[role="columnheader"]');
      const count = await columnHeaders.count();
      expect(count).toBeGreaterThanOrEqual(3);
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Viennin nimi' })
      ).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Luonut' })
      ).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Vientityyppi' })
      ).toBeVisible();
    });

    test('should show empty state when no exports exist', async ({ page }) => {
      await expect(page.getByText('Ei löydetty tietoja')).toBeVisible();
    });

    test('should have the column settings button', async ({ page }) => {
      await expect(page.locator('main').locator('button').last()).toBeVisible();
    });
  });

  test.describe('Classic Exports', () => {
    test('should load classic exports via direct URL', async ({ page }) => {
      // Note: Classic exports only works via direct URL, not SPA navigation
      await page.goto('/app/analytics/classic-exports');
      await expect(page).toHaveURL(/\/app\/analytics\/classic-exports/);
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });
  });

  test.describe('Data Imports', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/analytics/imports');
      await expect(page).toHaveURL(/\/app\/analytics\/imports/);
    });

    test('should load the data imports page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });
  });
});
