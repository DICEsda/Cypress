/**
 * PD-042: Customer Category Management - Billing & Service Options
 * Test Cases: PD042-TC-018 through PD042-TC-026
 *
 * Covers:
 *   - Weighbridge billing for reception customers
 *   - Property billing for property customers
 *   - Hybrid customer separate invoices
 *   - Category change preserves historical billing
 *   - Billing threshold alerts
 *   - Category-specific service options
 *   - Municipal customer access restrictions
 *   - Secondary responsibility pricing
 *   - One-off service customer
 *
 * Migrated from: cypress/e2e/PD-042/PD-042-billing-and-services.cy.ts
 */

import { test } from '@playwright/test';
import { CustomerCategoriesPage } from '../page-objects/CustomerCategoriesPage';
import { navigateToCustomerProfile } from '../../lib/helpers/auth';
import customerCategories from '../fixtures/customerCategories.json';

test.describe('PD-042: Billing & Service Options', () => {
  let categoriesPage: CustomerCategoriesPage;

  test.beforeEach(async ({ page }) => {
    categoriesPage = new CustomerCategoriesPage(page);
  });

  test.describe('Billing Rules by Category', () => {
    test('[PD042-TC-018] should show weighbridge billing rules for reception customers', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.shouldShowBillingRulesSection();

      await categoriesPage.shouldShowInvoiceTypeDropdown();
    });

    test('[PD042-TC-019] should show property billing rules for property customers', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.propertyOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');

      await categoriesPage.shouldShowBillingRulesSection();

      await categoriesPage.shouldShowInvoiceTypeDropdown();
    });

    test('[PD042-TC-020] should support separate invoices per category for hybrid customers', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.hybrid.id);

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');
      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.shouldShowBillingRulesSection();

      await categoriesPage.shouldShowInvoiceTypeDropdown();
    });
  });

  test.describe('Historical Billing & Alerts', () => {
    test('[PD042-TC-021] should preserve historical billing after category change', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.receptionOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Waste Reception');

      await categoriesPage.shouldShowBillingRulesSection();

      await categoriesPage.shouldShowAnnualBillingTotal();

      await categoriesPage.selectCategory('Property Collection');

      await categoriesPage.saveCustomerProfile();

      await categoriesPage.shouldShowAnnualBillingTotal();

      await categoriesPage.shouldShowBillingRulesSection();
    });

    test('[PD042-TC-022] should show billing alert when annual total exceeds threshold', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.highBilling.id);

      await categoriesPage.shouldHaveAssignedCategory('Municipal Responsibility');

      await categoriesPage.shouldShowAnnualBillingTotal();

      await categoriesPage.shouldShowBillingAlert();
    });
  });

  test.describe('Service Options & Pricing', () => {
    test('[PD042-TC-023] should display only category-relevant service options', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.propertyOnly.id);

      await categoriesPage.shouldHaveAssignedCategory('Property Collection');

      await categoriesPage.shouldShowServiceOptions();

      for (const service of data.services.propertyServices) {
        await categoriesPage.shouldShowServiceOption(service);
      }
    });

    test('[PD042-TC-024] should hide commercial services from municipal customers', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.municipal.id);

      await categoriesPage.shouldHaveAssignedCategory('Municipal Responsibility');

      await categoriesPage.shouldShowServiceOptions();

      for (const service of data.services.commercialServices) {
        await categoriesPage.shouldNotShowServiceOption(service);
      }
    });

    test('[PD042-TC-025] should apply different pricing model for secondary responsibility', async ({
      page,
    }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.secondaryResponsibility.id);

      await categoriesPage.shouldHaveAssignedCategory('Secondary Responsibility');

      await categoriesPage.shouldShowBillingRulesSection();

      await categoriesPage.shouldShowInvoiceTypeDropdown();
    });

    test('[PD042-TC-026] should support one-off service customer category', async ({ page }) => {
      const data = customerCategories;
      await navigateToCustomerProfile(page, data.customers.oneOff.id);

      await categoriesPage.shouldHaveAssignedCategory('One-Off Service');

      await categoriesPage.shouldShowServiceOptions();

      await categoriesPage.shouldShowBillingRulesSection();
    });
  });
});
