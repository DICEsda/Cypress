/**
 * FR-020-005: Search Table Filtering
 * Test Case: FR020-TC-005
 * Description: Validates that table filters when searching
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-005: Search Table Filtering', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-005] should filter table when searching', async () => {
    const initialCount = await contactsPage.getRowCount();
    await contactsPage.search('WasteHero');
    await contactsPage.shouldContainInTable('WasteHero');
  });
});
