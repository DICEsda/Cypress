/**
 * FR-020-014: Table Data Display
 * Test Case: FR020-TC-014
 * Description: Validates that customer data is displayed in table
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-014: Table Data Display', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-014] should display customer data in table', async ({ page }) => {
    await contactsPage.shouldShowTable();
    await expect(page.locator('table thead')).toContainText('Customer Name');
    await expect(page.locator('table thead')).toContainText('Primary Contact');
  });
});
