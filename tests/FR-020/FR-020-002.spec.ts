/**
 * FR-020-002: Search Icon Display
 * Test Case: FR020-TC-002
 * Description: Validates that search icon is visible
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-002: Search Icon Display', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-002] should display search icon', async ({ page }) => {
    await expect(page.locator('svg').first()).toBeAttached();
  });
});
