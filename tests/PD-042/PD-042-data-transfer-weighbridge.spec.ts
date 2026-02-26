/**
 * PD-042: Customer Category Management - Data Transfer & Weighbridge
 * Test Cases: PD042-TC-013 through PD042-TC-017
 *
 * Covers:
 *   - Reception customer data transfers to weighbridge
 *   - Property-only customer excluded from weighbridge
 *   - Customer updates sync across systems
 *   - Weighbridge search by Business ID
 *   - Data transfer respects category-based rules
 *
 * Migrated from: cypress/e2e/PD-042/PD-042-data-transfer-weighbridge.cy.ts
 */

import { test } from '@playwright/test';
import { CustomerCategoriesPage } from '../page-objects/CustomerCategoriesPage';
import { navigateToCustomerProfile } from '../../lib/helpers/auth';
import customerCategories from '../fixtures/customerCategories.json';

test.describe('PD-042: Data Transfer & Weighbridge', () => {
  let categoriesPage: CustomerCategoriesPage;

  test.beforeEach(async ({ page }) => {
    categoriesPage = new CustomerCategoriesPage(page);
  });

  test.describe('Weighbridge Transfer Rules', () => {
    test('[PD042-TC-013] should enable weighbridge data transfer for reception customers', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.shouldShowWeighbridgeTransferEnabled();
    });

    test('[PD042-TC-014] should disable weighbridge data transfer for property-only customers', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.propertyOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');

      await categoriesPage.shouldShowWeighbridgeTransferDisabled();
    });

    test('[PD042-TC-017] should enforce category-based data transfer rules', async ({ page }) => {
      const data = customerCategories;

      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);
      await categoriesPage.shouldShowWeighbridgeTransferEnabled();

      await navigateToCustomerProfile(page, data.customers.propertyOnly.id);
      await categoriesPage.shouldShowWeighbridgeTransferDisabled();
    });
  });

  test.describe('Sync & Business ID', () => {
    test('[PD042-TC-015] should show sync status for reception customer data', async ({ page }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.shouldShowBusinessIdField();

      await categoriesPage.shouldShowSyncStatusActive();
    });

    test('[PD042-TC-016] should display Business ID for weighbridge search', async ({ page }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);

      await categoriesPage.shouldShowBusinessIdField();

      await categoriesPage.shouldShowWeighbridgeTransferEnabled();

      await categoriesPage.shouldShowSyncStatusActive();
    });
  });
});
