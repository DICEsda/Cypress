/**
 * FR-020-021: Action Dropdown Functionality
 * Test Case: FR020-TC-021
 * Description: Validates that Action dropdown opens when clicked
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-021: Action Dropdown Functionality', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-021] should open Action menu when clicked', async () => {
    await contactsPage.clickActionDropdown();
  });
});
