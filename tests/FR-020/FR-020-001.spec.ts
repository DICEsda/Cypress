/**
 * FR-020-001: Search Input Display
 * Test Case: FR020-TC-001
 * Description: Validates that search input is visible in toolbar
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-001: Search Input Display', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-001] should display search input in toolbar', async () => {
    await contactsPage.shouldShowSearchInput();
  });
});
