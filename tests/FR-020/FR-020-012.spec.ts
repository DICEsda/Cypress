/**
 * FR-020-012: Reset Button Presence
 * Test Case: FR020-TC-012
 * Description: Validates that "Reset all" button is displayed
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-012: Reset Button Presence', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-012] should have "Reset all" button', async () => {
    await contactsPage.shouldShowResetButton();
  });
});
