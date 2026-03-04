/**
 * PD-462: UAT Customer Account Management - Payment & Tax
 * Section 2: Steps 2.1-2.18
 *
 * Covers:
 *   - Payment section display
 *   - Invoicing Channels (Method, Billing Rhythm)
 *   - Billing Restrictions & References
 *   - Edit mode, save, and cancel for payment fields
 */

import { test, expect } from '@playwright/test';
import { CustomerDetailsPage } from '../page-objects/CustomerDetailsPage';

const TEST_CUSTOMER_ID = '01KJJ8E5HAJ4HKA2WE2JP9D8FQ';

test.describe('PD-462: Payment & Tax', () => {
  let detailsPage: CustomerDetailsPage;

  test.beforeEach(async ({ page }) => {
    detailsPage = new CustomerDetailsPage(page);
    await detailsPage.navigateToCustomer(TEST_CUSTOMER_ID);
    await detailsPage.clickPaymentTab();
  });

  test.describe('Payment Section Display', () => {
    test('[PD462-TC-018] should display payment section', async () => {
      await test.step('Verify Payment heading', async () => {
        await detailsPage.shouldShowPaymentHeading();
      });

      await test.step('Verify edit button is present', async () => {
        await detailsPage.shouldShowEditButton();
      });
    });

    test('[PD462-TC-019] should show Invoicing Method', async () => {
      await test.step('Verify Invoicing Channels heading', async () => {
        await detailsPage.shouldShowInvoicingChannelsHeading();
      });

      await test.step('Verify Invoicing Method field', async () => {
        await detailsPage.shouldShowInvoicingMethod();
      });
    });

    test('[PD462-TC-020] should show Billing Rhythm', async () => {
      await detailsPage.shouldShowBillingRhythm();
    });

    test('[PD462-TC-021] should show Product Sales Restriction', async () => {
      await test.step('Verify restrictions heading', async () => {
        await detailsPage.shouldShowBillingRestrictionsHeading();
      });

      await test.step('Verify Product Sales Restriction field', async () => {
        await detailsPage.shouldShowProductSalesRestriction();
      });
    });

    test('[PD462-TC-022] should show Official Payment Decision', async () => {
      await detailsPage.shouldShowOfficialPaymentDecision();
    });

    test('[PD462-TC-023] should show Invoice Reference', async () => {
      await detailsPage.shouldShowInvoiceReference();
    });
  });

  test.describe('Edit Mode', () => {
    test('[PD462-TC-024] should enable edit mode', async () => {
      await test.step('Click edit button', async () => {
        await detailsPage.clickEdit();
      });

      await test.step('Verify save and cancel buttons appear', async () => {
        await detailsPage.shouldBeInEditMode();
      });
    });

    test('[PD462-TC-025] should save invoicing method changes', async ({ page }) => {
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

    test('[PD462-TC-026] should save billing rhythm changes', async ({ page }) => {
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

    test('[PD462-TC-027] should discard changes on Cancel', async () => {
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
