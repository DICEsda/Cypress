/**
 * FR-020-020: Action Dropdown Presence
 * Test Case: FR020-TC-020
 * Description: Validates that Action dropdown is displayed
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-020: Action Dropdown Presence', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-020] should have Action dropdown', async () => {
    await contactsPage.shouldShowActionDropdown();
  });
});
