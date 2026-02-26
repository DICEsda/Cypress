/**
 * FR-020-007: Partial Match Search
 * Test Case: FR020-TC-007
 * Description: Validates that search supports partial matches
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-007: Partial Match Search', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-007] should support partial matches', async () => {
    await contactsPage.search('Waste');
    await contactsPage.shouldContainInTable('WasteHero');
  });
});
