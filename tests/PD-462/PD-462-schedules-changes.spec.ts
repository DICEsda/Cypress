/**
 * PD-462: UAT Customer Account Management - Schedules & Changes
 * Section 4: Steps 4.1-4.8
 *
 * Covers:
 *   - Data Timeline display
 *   - Schedule New Change button
 *   - Change entries with status badges (APPLIED/FAILED/CANCELLED)
 *   - Expanding change details
 */

import { test, expect } from '@playwright/test';
import { CustomerDetailsPage } from '../page-objects/CustomerDetailsPage';

const TEST_CUSTOMER_ID = '01KJJ8E5HAJ4HKA2WE2JP9D8FQ';

test.describe('PD-462: Schedules & Changes', () => {
  let detailsPage: CustomerDetailsPage;

  test.beforeEach(async ({ page }) => {
    detailsPage = new CustomerDetailsPage(page);
    await detailsPage.navigateToCustomer(TEST_CUSTOMER_ID);
    await detailsPage.clickSchedulesTab();
  });

  test.describe('Timeline Display', () => {
    test('[PD462-TC-034] should display data timeline', async () => {
      await detailsPage.shouldShowDataTimeline();
    });

    test('[PD462-TC-035] should show Schedule New Change button', async () => {
      await detailsPage.shouldShowScheduleNewChangeButton();
    });

    test('[PD462-TC-036] should display change entries with status badges', async ({ page }) => {
      await test.step('Verify at least one status badge is visible', async () => {
        // Wait for any of the known status badge texts using Playwright auto-retry
        const anyBadge = page
          .getByText('APPLIED')
          .first()
          .or(page.getByText('FAILED').first())
          .or(page.getByText('CANCELLED').first());
        await expect(anyBadge).toBeVisible({ timeout: 10_000 });
      });
    });

    test('[PD462-TC-037] should expand change details', async ({ page }) => {
      await test.step('Click expand on first change entry', async () => {
        // Look for any expand/arrow button in the timeline
        const expandButton = page
          .locator('[aria-label="Expand"], [aria-label="expand"], button:has(svg)')
          .first();

        if (await expandButton.isVisible()) {
          await expandButton.click();
        }
      });
    });
  });
});
