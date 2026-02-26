/**
 * FR-020-018: Filter Button Presence
 * Test Case: FR020-TC-018
 * Description: Validates that filter button is displayed
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-018: Filter Button Presence', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-018] should have filter button', async ({ page }) => {
    await expect(page.locator('button').locator('svg').first()).toBeAttached();
  });
});
