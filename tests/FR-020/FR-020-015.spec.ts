/**
 * FR-020-015: Actionable Rows
 * Test Case: FR020-TC-015
 * Description: Validates that table rows have actionable elements
 */

import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '../../lib/helpers/auth';

test.describe('FR-020-015: Actionable Rows', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await navigateToContacts(page);
  });

  test('[FR020-TC-015] should have actionable rows', async ({ page }) => {
    await expect(page.locator('table tbody tr').first()).toBeVisible();
    await expect(
      page.locator('table tbody tr').first().getByRole('button', { name: 'View' })
    ).toBeAttached();
  });
});
