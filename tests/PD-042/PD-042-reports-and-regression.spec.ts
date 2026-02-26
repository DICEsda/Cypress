/**
 * PD-042: Customer Category Management - Reports & Regression
 * Test Cases: PD042-TC-027 through PD042-TC-030
 *
 * Covers:
 *   - Category acts as filter in reports
 *   - Reports segment by statutory classification
 *   - Reports segment by service usage type
 *   - Category changes do not disrupt historical data (regression)
 *
 * Migrated from: cypress/e2e/PD-042/PD-042-reports-and-regression.cy.ts
 */

import { test } from '@playwright/test';
import { CustomerCategoriesPage } from '../page-objects/CustomerCategoriesPage';
import { navigateToCustomerProfile, navigateToReports } from '../../lib/helpers/auth';
import customerCategories from '../fixtures/customerCategories.json';

test.describe('PD-042: Reports & Regression', () => {
  let categoriesPage: CustomerCategoriesPage;

  test.beforeEach(async ({ page }) => {
    categoriesPage = new CustomerCategoriesPage(page);
  });

  test.describe('Report Filters', () => {
    test.beforeEach(async ({ page }) => {
      await navigateToReports(page);
    });

    test('[PD042-TC-027] should show category filter on reports page', async () => {
      await categoriesPage.shouldShowReportCategoryFilter();

      await categoriesPage.shouldShowReportTable();
    });

    test('[PD042-TC-028] should filter reports by statutory classification', async () => {
      await categoriesPage.shouldShowReportCategoryFilter();

      await categoriesPage.selectReportCategoryFilter('Municipal Responsibility');

      await categoriesPage.shouldShowReportRows();
    });

    test('[PD042-TC-029] should filter reports by service usage type', async () => {
      await categoriesPage.shouldShowReportCategoryFilter();

      await categoriesPage.selectReportCategoryFilter('Waste Reception');

      await categoriesPage.shouldShowReportRows();
    });
  });

  test.describe('Regression: Historical Data Integrity', () => {
    test('[PD042-TC-030] should not disrupt historical data when categories change', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.hybrid.id);

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');
      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.shouldShowBillingRulesSection();
      await categoriesPage.shouldShowAnnualBillingTotal();

      await categoriesPage.removeCategory('Property Collection');

      await categoriesPage.saveCustomerProfile();

      await categoriesPage.shouldShowAnnualBillingTotal();

      await categoriesPage.shouldShowBillingRulesSection();

      await categoriesPage.selectCategory('Property Collection');
      await categoriesPage.saveCustomerProfile();

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');
      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');
    });
  });
});
