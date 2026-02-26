/**
 * FR-020-004: Search Input Typing
 * Test Case: FR020-TC-004
 * Description: Validates that user can type in search input
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-004: Search Input Typing', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-004] should allow typing in search input', async () => {
    await contactsPage.search('WasteHero');
    await contactsPage.shouldHaveSearchValue('WasteHero');
  });
});
