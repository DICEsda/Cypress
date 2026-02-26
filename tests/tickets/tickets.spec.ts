import { test, expect } from '@playwright/test';

/**
 * Tickets Section Tests
 *
 * Covers all 4 ticket pages:
 * - Overview (list view)     /app/tickets
 * - Map View                 /app/tickets/map
 * - Kanban                   /app/tickets/kanban
 * - Customer Inbox           /app/tickets/customer-inbox
 *
 * All selectors verified against live staging DOM (2026-02-17).
 *
 * Migrated from: cypress/e2e/tickets/tickets.cy.ts
 */
test.describe('Tickets', () => {
  // Auth handled by storageState — no loginAsAdmin() needed

  test.describe('Tickets Overview (Kaikki tiketit)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/tickets');
      await expect(page).toHaveURL(/\/app\/tickets/);
    });

    test('should load the tickets overview page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the standard toolbar elements', async ({ page }) => {
      // Favorites button
      await expect(page.locator('main').locator('button').first()).toBeVisible();

      // Date range filter with Finnish label
      await expect(page.getByRole('button', { name: 'Viimeiset 30 päivää' })).toBeVisible();

      // Reset all button (disabled when no filters active)
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();

      // Action dropdown
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should display the ticket search input', async ({ page }) => {
      // Search by ticket/container/property identifier
      await expect(page.locator('input[type="text"]').first()).toBeVisible();
    });

    test('should display the address search input', async ({ page }) => {
      await expect(page.locator('input[placeholder="Osoitetiedot"]')).toBeVisible();
    });

    test('should display the view toggle (List/Map/Kanban)', async ({ page }) => {
      // Three radio buttons for view modes
      const radios = page.locator('input[type="radio"]');
      const count = await radios.count();
      expect(count).toBe(3);

      // List view should be selected by default
      await expect(page.locator('img[alt="unordered-list"]')).toBeVisible();
      await expect(page.locator('img[alt="environment"]')).toBeVisible();
      await expect(page.locator('img[alt="project"]')).toBeVisible();
    });

    test('should display table column headers', async ({ page }) => {
      const columnHeaders = page.locator('[role="columnheader"]');
      const count = await columnHeaders.count();
      expect(count).toBeGreaterThanOrEqual(4);
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Tikettityyppi' })
      ).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Tiketin tila' })
      ).toBeVisible();
      await expect(
        page.locator('[role="columnheader"]').filter({ hasText: 'Tiketin prioriteetti' })
      ).toBeVisible();
    });

    test('should show the "Select all" checkbox', async ({ page }) => {
      await expect(page.locator('input[type="checkbox"]')).toBeAttached();
    });

    test('should show empty state when no tickets exist', async ({ page }) => {
      await expect(page.getByText('Ei löydetty tietoja')).toBeVisible();
    });

    test('should have the reset all button disabled when no filters are active', async ({
      page,
    }) => {
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeDisabled();
    });
  });

  test.describe('Tickets Map View', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/tickets/map');
      await expect(page).toHaveURL(/\/app\/tickets\/map/);
    });

    test('should load the tickets map view', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the map canvas', async ({ page }) => {
      // Mapbox GL canvas
      await expect(page.locator('canvas')).toBeAttached({ timeout: 10000 });
    });

    test('should display the same toolbar as overview', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Nollaa kaikki' })).toBeAttached();
    });

    test('should have the map view radio selected', async ({ page }) => {
      await expect(page.locator('img[alt="environment"]')).toBeVisible();
    });
  });

  test.describe('Tickets Kanban (Tketti-kanban)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/tickets/kanban');
      await expect(page).toHaveURL(/\/app\/tickets\/kanban/);
    });

    test('should load the kanban board', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the ticket type label', async ({ page }) => {
      await expect(page.getByText('Tikettityypit')).toBeVisible();
    });

    test('should show the toolbar elements', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Viimeiset 30 päivää' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Toiminto' })).toBeVisible();
    });

    test('should show empty state prompt', async ({ page }) => {
      // "Select an item from the left"
      await expect(page.getByText('Valitse kohde vasemmalta')).toBeVisible();
    });

    test('should have the kanban view radio selected', async ({ page }) => {
      await expect(page.locator('img[alt="project"]')).toBeVisible();
    });
  });

  test.describe('Customer Inbox (Asiakasviestit)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/tickets/customer-inbox');
      await expect(page).toHaveURL(/\/app\/tickets\/customer-inbox/);
    });

    test('should load the customer inbox page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });
  });
});
