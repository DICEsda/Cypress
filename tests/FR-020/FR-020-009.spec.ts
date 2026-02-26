/**
 * FR-020-009: Search by Customer Name
 * Test Case: FR020-TC-009
 * Description: Validates search by customer name
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-009: Search by Customer Name', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-009] should search by customer name', async () => {
    await contactsPage.search('asdf');
    await contactsPage.shouldContainInTable('asdf');
  });
});
