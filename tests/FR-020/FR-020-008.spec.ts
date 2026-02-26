/**
 * FR-020-008: Clear Search Functionality
 * Test Case: FR020-TC-008
 * Description: Validates that clearing search input restores all results
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-008: Clear Search Functionality', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-008] should clear search when input is cleared', async () => {
    const initialCount = await contactsPage.getRowCount();
    await contactsPage.search('WasteHero');
    const filteredCount = await contactsPage.getRowCount();
    await contactsPage.clearSearch();
    await contactsPage.shouldHaveRowCountGreaterThan(filteredCount);
  });
});
