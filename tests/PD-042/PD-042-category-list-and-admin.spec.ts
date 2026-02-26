/**
 * PD-042: Customer Category Management - Category List & Admin Access
 * Test Cases: PD042-TC-001 through PD042-TC-006
 *
 * Covers:
 *   - Category list page display
 *   - Available category types
 *   - Default categories (Property Collection, Waste Reception)
 *   - Name and Description columns
 *   - Admin-only access
 *
 * Migrated from: cypress/e2e/PD-042/PD-042-category-list-and-admin.cy.ts
 */

import { test, expect } from '@playwright/test';
import { CustomerCategoriesPage } from '../page-objects/CustomerCategoriesPage';
import { navigateToCustomerCategories } from '../../lib/helpers/auth';

test.describe('PD-042: Category List & Admin Access', () => {
  let categoriesPage: CustomerCategoriesPage;

  test.beforeEach(async ({ page }) => {
    categoriesPage = new CustomerCategoriesPage(page);
    await navigateToCustomerCategories(page);
  });

  test.describe('Category List Page', () => {
    test('[PD042-TC-001] should display customer categories list page', async ({ page }) => {
      await categoriesPage.shouldShowCategoryList();

      await expect(page).toHaveURL(/\/customer-management\/customer-categories/);
    });

    test('[PD042-TC-002] should list all available customer category types', async () => {
      await categoriesPage.shouldHaveCategoryCountGreaterThan(1);

      await categoriesPage.shouldContainCategory('Property Collection');

      await categoriesPage.shouldContainCategory('Waste Reception');
    });

    test('[PD042-TC-005] should display Name and Description columns in category list', async () => {
      await categoriesPage.shouldShowCategoryColumns();
    });
  });

  test.describe('Default Categories', () => {
    test('[PD042-TC-003] should have default "Property Collection" category type', async () => {
      await categoriesPage.shouldHaveDefaultCategoryPropertyCollection();
    });

    test('[PD042-TC-004] should have default "Waste Reception" category type', async () => {
      await categoriesPage.shouldHaveDefaultCategoryWasteReception();
    });
  });

  test.describe('Admin Access', () => {
    test('[PD042-TC-006] should show admin controls for category management', async () => {
      await categoriesPage.shouldShowAdminControls();

      await categoriesPage.shouldShowCategoryList();
    });
  });
});
