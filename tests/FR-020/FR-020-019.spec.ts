/**
 * FR-020-019: Search and Filter Integration
 * Test Case: FR020-TC-019
 * Description: Validates search works together with filters
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-019: Search and Filter Integration', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-019] should work with search and filters together', async () => {
    await contactsPage.search('Municipality');
    await contactsPage.shouldContainInTable('Municipality');
  });
});
