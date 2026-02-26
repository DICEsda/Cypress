/**
 * FR-020-011: No Results Display
 * Test Case: FR020-TC-011
 * Description: Validates "no results" message for non-existent search
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-011: No Results Display', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-011] should show no results for non-existent search', async () => {
    await contactsPage.search('xyznonexistent123');
    await contactsPage.shouldShowNoData();
  });
});
