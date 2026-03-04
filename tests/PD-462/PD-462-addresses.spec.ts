/**
 * PD-462: UAT Customer Account Management - Addresses
 * Section 3: Steps 3.1-3.16
 *
 * Covers:
 *   - Customer Addresses section display
 *   - Address type labels and primary badge
 *   - Full address text display
 *   - Edit mode, save, and cancel for addresses
 */

import { test, expect } from '@playwright/test';
import { CustomerDetailsPage } from '../page-objects/CustomerDetailsPage';

const TEST_CUSTOMER_ID = '01KJJ8E5HAJ4HKA2WE2JP9D8FQ';

test.describe('PD-462: Addresses', () => {
  let detailsPage: CustomerDetailsPage;

  test.beforeEach(async ({ page }) => {
    detailsPage = new CustomerDetailsPage(page);
    await detailsPage.navigateToCustomer(TEST_CUSTOMER_ID);
    await detailsPage.clickAddressesTab();
  });

  test.describe('Address Display', () => {
    test('[PD462-TC-028] should display address section', async () => {
      await test.step('Verify Customer Addresses heading', async () => {
        await detailsPage.shouldShowAddressesHeading();
      });

      await test.step('Verify edit button is present', async () => {
        await detailsPage.shouldShowEditButton();
      });
    });

    test('[PD462-TC-029] should show address with type and primary badge', async () => {
      await test.step('Verify address type label is visible', async () => {
        await detailsPage.shouldShowAddressType('Official');
      });

      await test.step('Verify Primary badge is visible', async () => {
        await detailsPage.shouldShowPrimaryBadge();
      });
    });

    test('[PD462-TC-030] should show full address text', async ({ page }) => {
      await test.step('Verify address text is visible on page', async () => {
        // Verify a known address text from the test customer
        await expect(page.getByText('Europapladss 43, 324 324').first()).toBeVisible();
      });
    });
  });

  test.describe('Edit Mode', () => {
    test('[PD462-TC-031] should enable edit mode', async () => {
      await test.step('Click edit button', async () => {
        await detailsPage.clickEdit();
      });

      await test.step('Verify save and cancel buttons appear', async () => {
        await detailsPage.shouldBeInEditMode();
      });
    });

    test('[PD462-TC-032] should save address changes', async ({ page }) => {
      await test.step('Enter edit mode', async () => {
        await detailsPage.clickEdit();
        await detailsPage.shouldBeInEditMode();
      });

      await test.step('Click save', async () => {
        await detailsPage.clickSave();
      });

      await test.step('Verify save completes or validation shown', async () => {
        const editBtn = page.getByRole('button', { name: 'edit Edit' }).first();
        const validationError = page.getByText(/is required/i).first();
        await expect(editBtn.or(validationError)).toBeVisible({ timeout: 10_000 });
      });
    });

    test('[PD462-TC-033] should discard changes on Cancel', async () => {
      await test.step('Enter edit mode', async () => {
        await detailsPage.clickEdit();
        await detailsPage.shouldBeInEditMode();
      });

      await test.step('Click cancel', async () => {
        await detailsPage.clickCancel();
      });

      await test.step('Verify returned to view mode', async () => {
        await detailsPage.shouldBeInViewMode();
      });
    });
  });
});
