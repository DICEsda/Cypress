/**
 * PD-042: Customer Category Management - Category Assignment
 * Test Cases: PD042-TC-007 through PD042-TC-012
 *
 * Covers:
 *   - Assign single category to customer
 *   - Assign multiple categories to customer
 *   - Customer profile displays assigned categories
 *   - Remove category from customer
 *   - Category assignment persists after reload
 *   - Hybrid customer with both collection and reception types
 *
 * Migrated from: cypress/e2e/PD-042/PD-042-category-assignment.cy.ts
 */

import { test } from '@playwright/test';
import { CustomerCategoriesPage } from '../page-objects/CustomerCategoriesPage';
import { navigateToCustomerProfile } from '../../lib/helpers/auth';
import customerCategories from '../fixtures/customerCategories.json';

test.describe('PD-042: Category Assignment', () => {
  let categoriesPage: CustomerCategoriesPage;

  test.beforeEach(async ({ page }) => {
    categoriesPage = new CustomerCategoriesPage(page);
  });

  test.describe('Assign Categories', () => {
    test('[PD042-TC-007] should assign a single category to a customer', async ({ page }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.propertyOnly.id);

      await categoriesPage.shouldShowCategorySelector();

      await categoriesPage.selectCategory('Property Collection');

      await categoriesPage.saveCustomerProfile();

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');
    });

    test('[PD042-TC-008] should assign multiple categories to a single customer', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.hybrid.id);

      await categoriesPage.shouldShowCategorySelector();

      await categoriesPage.selectCategory('Property Collection');

      await categoriesPage.selectCategory('Waste Reception');

      await categoriesPage.saveCustomerProfile();

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');
      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');
      await categoriesPage.shouldHaveMultipleCategories(2);
    });
  });

  test.describe('View & Remove Categories', () => {
    test('[PD042-TC-009] should display assigned categories on customer profile', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);

      await categoriesPage.shouldShowCategorySelector();

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');
    });

    test('[PD042-TC-010] should remove a category from a customer', async ({ page }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.hybrid.id);

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');
      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.removeCategory('Property Collection');

      await categoriesPage.saveCustomerProfile();

      await categoriesPage.shouldNotHaveAssignedCategory('Property Collection');

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');
    });
  });

  test.describe('Persistence & Hybrid', () => {
    test('[PD042-TC-011] should persist category assignment after page reload', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await page.reload();

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');
    });

    test('[PD042-TC-012] should support hybrid customer with both collection and reception types', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.hybrid.id);

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.shouldHaveMultipleCategories(2);
    });
  });
});
