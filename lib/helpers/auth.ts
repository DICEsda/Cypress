import { Page, expect } from '@playwright/test';

/**
 * Navigate to Contacts page (assumes already authenticated via storageState)
 */
export async function navigateToContacts(page: Page): Promise<void> {
  await page.goto('/app/customer-management/contacts');
  await expect(page).toHaveURL(/\/customer-management\/contacts/);
}

/**
 * Navigate to Customer Categories page
 */
export async function navigateToCustomerCategories(page: Page): Promise<void> {
  await page.goto('/app/customer-management/customer-categories');
  await expect(page).toHaveURL(/\/customer-management\/customer-categories/);
}

/**
 * Navigate to a specific customer profile
 */
export async function navigateToCustomerProfile(page: Page, customerId: string): Promise<void> {
  await page.goto(`/app/customer-management/contacts/${customerId}`);
  await expect(page).toHaveURL(new RegExp(`/customer-management/contacts/${customerId}`));
}

/**
 * Navigate to Reports page
 */
export async function navigateToReports(page: Page): Promise<void> {
  await page.goto('/app/reports');
  await expect(page).toHaveURL(/\/reports/);
}

/**
 * Navigate to Dashboard page
 */
export async function navigateToDashboard(page: Page): Promise<void> {
  await page.goto('/app/dashboard');
  await expect(page).toHaveURL(/\/app\/dashboard/);
}

/**
 * Navigate to a specific customer's Details page
 */
export async function navigateToCustomerDetails(page: Page, customerId: string): Promise<void> {
  await page.goto(`/app/customer-management/contacts/id/${customerId}/details`);
  await expect(page).toHaveURL(
    new RegExp(`/customer-management/contacts/id/${customerId}/details`)
  );
}
