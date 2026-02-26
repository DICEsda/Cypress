/**
 * FR-020-017: Row Selection Checkboxes
 * Test Case: FR020-TC-017
 * Description: Validates that table rows have selection checkboxes
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-017: Row Selection Checkboxes', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-017] should allow selecting rows with checkboxes', async ({ page }) => {
    await expect(
      page.locator('table tbody tr').first().locator('input[type="checkbox"]')
    ).toBeAttached();
  });
});
