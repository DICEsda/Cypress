/**
 * PD-462: UAT Customer Account Management - Others
 * Section 5: Steps 5.1-5.6
 *
 * Covers:
 *   - Others section heading
 *   - Non-disclosure Restriction checkbox
 *   - Data Disclosure Restriction checkbox
 *   - Block direct marketing checkbox
 *   - Saving restriction changes
 */

import { test, expect } from '@playwright/test';
import { CustomerDetailsPage } from '../page-objects/CustomerDetailsPage';

const TEST_CUSTOMER_ID = '01KJJ8E5HAJ4HKA2WE2JP9D8FQ';

test.describe('PD-462: Others', () => {
  let detailsPage: CustomerDetailsPage;

  test.beforeEach(async ({ page }) => {
    detailsPage = new CustomerDetailsPage(page);
    await detailsPage.navigateToCustomer(TEST_CUSTOMER_ID);
    await detailsPage.clickOthersTab();
  });

  test.describe('Restriction Checkboxes', () => {
    test('[PD462-TC-038] should display Others section', async () => {
      await detailsPage.shouldShowOthersHeading();
    });

    test(
      '[PD462-TC-039] should show Non-disclosure Restriction checkbox',
      async () => {
        await detailsPage.shouldShowNonDisclosureCheckbox();
      }
    );

    test(
      '[PD462-TC-040] should show Data Disclosure Restriction checkbox',
      async () => {
        await detailsPage.shouldShowDataDisclosureCheckbox();
      }
    );

    test(
      '[PD462-TC-041] should show Block direct marketing checkbox',
      async () => {
        await detailsPage.shouldShowBlockMarketingCheckbox();
      }
    );

    test('[PD462-TC-042] should save restriction changes', async () => {
      await test.step('Verify save button is available', async () => {
        await detailsPage.shouldShowSaveButton();
      });

      await test.step('Click save', async () => {
        await detailsPage.clickSave();
      });
    });
  });
});
