/**
 * FR-020-023: Page Navigation Regression
 * Test Case: FR020-TC-023
 * Description: Validates search doesn't break when navigating between pages
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-023: Page Navigation Regression', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-023] should not break when switching pages', async ({ page }) => {
    await contactsPage.search('WasteHero');

    await page.getByText('Properties').click();
    await page.waitForTimeout(1000);

    await page.getByText('Contacts').click();
    await page.waitForTimeout(1000);

    await contactsPage.shouldShowSearchInput();
  });
});
