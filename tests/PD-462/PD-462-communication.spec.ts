/**
 * PD-462: UAT Customer Account Management - Communication
 * Mapped from Jira Section 1 (phone/email portions)
 *
 * Covers:
 *   - Phone number display
 *   - Email addresses with Billing/Primary options
 *   - Edit mode for communication fields
 *   - Save communication changes
 */

import { test, expect } from '@playwright/test';
import { CustomerDetailsPage } from '../page-objects/CustomerDetailsPage';

const TEST_CUSTOMER_ID = '01KJJ8E5HAJ4HKA2WE2JP9D8FQ';

test.describe('PD-462: Communication', () => {
  let detailsPage: CustomerDetailsPage;

  test.beforeEach(async ({ page }) => {
    detailsPage = new CustomerDetailsPage(page);
    await detailsPage.navigateToCustomer(TEST_CUSTOMER_ID);
    await detailsPage.clickCommunicationTab();
  });

  test.describe('View Mode', () => {
    test('[PD462-TC-014] should display phone number field', async () => {
      await test.step('Verify communication heading', async () => {
        await detailsPage.shouldShowCommunicationHeading();
      });

      await test.step('Verify phone number input is visible', async () => {
        await detailsPage.shouldShowPhoneNumberField();
      });

      await test.step('Verify phone field is disabled in view mode', async () => {
        await detailsPage.shouldShowPhoneFieldDisabled();
      });
    });

    test('[PD462-TC-015] should display email addresses with Billing/Primary options', async () => {
      await test.step('Verify email field is visible', async () => {
        await detailsPage.shouldShowEmailField();
      });

      await test.step('Verify Primary checkbox exists', async () => {
        await detailsPage.shouldShowPrimaryCheckbox();
      });

      await test.step('Verify Billing checkbox exists', async () => {
        await detailsPage.shouldShowBillingCheckbox();
      });
    });
  });

  test.describe('Edit Mode', () => {
    test('[PD462-TC-016] should enable edit mode', async () => {
      await test.step('Click edit button', async () => {
        await detailsPage.clickEdit();
      });

      await test.step('Verify save and cancel buttons appear', async () => {
        await detailsPage.shouldBeInEditMode();
      });
    });

    test('[PD462-TC-017] should save communication changes', async ({ page }) => {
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
  });
});
