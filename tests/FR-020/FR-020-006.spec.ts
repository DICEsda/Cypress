/**
 * FR-020-006: Case-Insensitive Search
 * Test Case: FR020-TC-006
 * Description: Validates that search is case-insensitive
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-006: Case-Insensitive Search', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-006] should be case-insensitive', async () => {
    await contactsPage.search('wastehero');
    await contactsPage.shouldContainInTable('WasteHero');
  });
});
