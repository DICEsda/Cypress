/**
 * FR-020-016: Pagination Support
 * Test Case: FR020-TC-016
 * Description: Validates that table supports pagination
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-016: Pagination Support', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-016] should support pagination', async ({ page }) => {
    await contactsPage.shouldShowPagination();
    await expect(page.locator('button').first()).toBeAttached();
  });
});
