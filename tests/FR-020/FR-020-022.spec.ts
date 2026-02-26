/**
 * FR-020-022: Search Performance
 * Test Case: FR020-TC-022
 * Description: Validates that search responds within 3 seconds
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-022: Search Performance', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-022] should respond to search quickly', async () => {
    const startTime = Date.now();
    await contactsPage.search('WasteHero');
    await contactsPage.shouldContainInTable('WasteHero');
    const duration = Date.now() - startTime;
    expect(duration).toBeLessThan(3000);
  });
});
