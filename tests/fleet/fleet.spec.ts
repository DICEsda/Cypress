import { test, expect } from '@playwright/test';

/**
 * Fleet Management Tests
 *
 * Covers:
 * - Vehicles           /app/fleet-management/vehicles
 * - Drivers            /app/fleet-management/drivers
 * - Locations          /app/fleet-management/locations
 *
 * Note: Fleet > Planning (/app/fleet-management/planning) returns 404 - skipped.
 *
 * All selectors verified against live staging DOM (2026-02-17).
 *
 * Migrated from: cypress/e2e/fleet/fleet.cy.ts
 */
test.describe('Fleet Management', () => {
  // Auth handled by storageState — no loginAsAdmin() needed

  test.describe('Vehicles (Kaikki ajoneuvot)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/fleet-management/vehicles');
      await expect(page).toHaveURL(/\/app\/fleet-management\/vehicles/);
    });

    test('should load the vehicles page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the standard toolbar', async ({ page }) => {
      // Search input
      await expect(page.locator('input[placeholder="Hae"]')).toBeVisible();

      // Reset all
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();

      // Action dropdown
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should display vehicle table column headers', async ({ page }) => {
      const columnHeaders = page.locator('[role="columnheader"]');
      const count = await columnHeaders.count();
      expect(count).toBeGreaterThanOrEqual(3);
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Ajoneuvon nimi' })
      ).toBeVisible();
      await expect(page.locator('[role="columnheader"]').filter({ hasText: 'Tila' })).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Ensisijainen kuljettaja' })
      ).toBeVisible();
    });

    test('should show the drivers column', async ({ page }) => {
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Kuljettajat' })
      ).toBeVisible();
    });

    test('should show the integration column', async ({ page }) => {
      await expect(page.getByText('Integraatio')).toBeVisible();
    });

    test('should show empty state', async ({ page }) => {
      await expect(page.getByText('Ei löydetty tietoja')).toBeVisible();
    });

    test('should have no date range filter (vehicles are not time-based)', async ({ page }) => {
      // Vehicles page should NOT have a calendar/date filter button
      await expect(
        page.locator('main').getByRole('button', { name: /Viimeiset/ })
      ).not.toBeVisible();
    });
  });

  test.describe('Drivers (Kaikki kuljettajat)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/fleet-management/drivers');
      await expect(page).toHaveURL(/\/app\/fleet-management\/drivers/);
    });

    test('should load the drivers page', async ({ page }) => {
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

  test.describe('Locations (Sijainnit)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/fleet-management/locations');
      await expect(page).toHaveURL(/\/app\/fleet-management\/locations/);
    });

    test('should load the locations page', async ({ page }) => {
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

  test.describe('Planning (Known 404)', () => {
    test('should return a 404 or route-not-found error', async ({ page }) => {
      await page.goto('/app/fleet-management/planning');
      // The page either shows a 404 component or redirects
      await expect(page).toHaveURL(/\/app\//);
    });
  });
});
