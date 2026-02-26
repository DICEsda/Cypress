import { test, expect } from '@playwright/test';

/**
 * Asset Management Tests
 *
 * Covers:
 * - Containers (list)    /app/asset-management/containers
 * - Containers (map)     /app/asset-management/containers/map
 * - Container Groups     /app/asset-management/container-group
 *
 * All selectors verified against live staging DOM (2026-02-17).
 *
 * Migrated from: cypress/e2e/assets/assets.cy.ts
 */
test.describe('Asset Management', () => {
  // Auth handled by storageState — no loginAsAdmin() needed

  test.describe('Containers - List View (Kaikki astiat)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/asset-management/containers');
      await expect(page).toHaveURL(/\/app\/asset-management\/containers/);
    });

    test('should load the containers page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the standard toolbar', async ({ page }) => {
      // Reset all
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();

      // Action dropdown
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should display the container-specific search fields', async ({ page }) => {
      // Container address search
      await expect(page.locator('input[placeholder="Astian osoite"]')).toBeVisible();

      // Property number search
      await expect(page.locator('input[placeholder="Kiinteistön numero"]')).toBeVisible();

      // Container ID search
      await expect(page.locator('input[placeholder="Astian ID"]')).toBeVisible();
    });

    test('should display the view toggle (List/Map)', async ({ page }) => {
      const radios = page.locator('input[type="radio"]');
      const count = await radios.count();
      expect(count).toBe(2);
      await expect(page.locator('img[alt="unordered-list"]')).toBeVisible();
      await expect(page.locator('img[alt="environment"]')).toBeVisible();
    });

    test('should display container table column headers', async ({ page }) => {
      const columnHeaders = page.locator('[role="columnheader"]');
      const count = await columnHeaders.count();
      expect(count).toBeGreaterThanOrEqual(5);
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Astian ID' })
      ).toBeVisible();
      await expect(page.locator('[role="columnheader"]').filter({ hasText: 'Tila' })).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Jätejae' })
      ).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Astian tyyppi' })
      ).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Astian osoite' })
      ).toBeVisible();
    });

    test('should show the collection setting column', async ({ page }) => {
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Keräysasetus' })
      ).toBeVisible();
    });

    test('should show the "Select all" checkbox', async ({ page }) => {
      await expect(page.locator('input[type="checkbox"]')).toBeAttached();
    });

    test('should show empty state', async ({ page }) => {
      await expect(page.getByText('Ei löydetty tietoja')).toBeVisible();
    });

    test('should have reset all button disabled by default', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeDisabled();
    });
  });

  test.describe('Containers - Map View', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/asset-management/containers/map');
      await expect(page).toHaveURL(/\/app\/asset-management\/containers\/map/);
    });

    test('should load the container map view', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the map canvas', async ({ page }) => {
      await expect(page.locator('canvas')).toBeAttached({ timeout: 10000 });
    });

    test('should display the container-specific search fields on map view', async ({ page }) => {
      await expect(page.locator('input[placeholder="Astian osoite"]')).toBeVisible();
      await expect(page.locator('input[placeholder="Kiinteistön numero"]')).toBeVisible();
      await expect(page.locator('input[placeholder="Astian ID"]')).toBeVisible();
    });

    test('should show the toolbar on map view', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();
    });
  });

  test.describe('Container Groups (Kaikki astiaryhmät)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/asset-management/container-group');
      await expect(page).toHaveURL(/\/app\/asset-management\/container-group/);
    });

    test('should load the container groups page', async ({ page }) => {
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
});
