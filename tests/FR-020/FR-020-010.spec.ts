/**
 * FR-020-010: Search by Phone Number
 * Test Case: FR020-TC-010
 * Description: Validates search by phone number
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-010: Search by Phone Number', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-010] should search by phone number', async () => {
    await contactsPage.search('+467');
    await contactsPage.shouldContainInTable('+467');
  });
});
