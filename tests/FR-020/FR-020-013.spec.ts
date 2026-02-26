/**
 * FR-020-013: Reset Button Functionality
 * Test Case: FR020-TC-013
 * Description: Validates that "Reset all" button clears search
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-013: Reset Button Functionality', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-013] should clear search when "Reset all" is clicked', async () => {
    await contactsPage.search('WasteHero');
    await contactsPage.clickResetAll();
    const value = await contactsPage.getSearchInputValue();
    expect(value).toBe('');
  });
});
