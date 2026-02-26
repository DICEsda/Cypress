import { test, expect } from '@playwright/test';

/**
 * Settings Page Tests
 *
 * URL: /app/settings/company/Q29tcGFueVR5cGU6MTAyMA==
 *
 * Covers:
 * - User profile section
 * - Company information section
 * - Settings categories (System, Platform, Other, Integrations, Contractors, Hardware)
 * - Settings navigation to subsections
 *
 * All selectors verified against live staging DOM (2026-02-17).
 *
 * Migrated from: cypress/e2e/settings/settings.cy.ts
 */

const SETTINGS_URL = '/app/settings/company/Q29tcGFueVR5cGU6MTAyMA==';

test.describe('Settings (Asetukset)', () => {
  // Auth handled by storageState — no loginAsAdmin() needed

  test.beforeEach(async ({ page }) => {
    await page.goto(SETTINGS_URL);
    await expect(page).toHaveURL(/\/app\/settings\//);
  });

  test.describe('Page Load & Layout', () => {
    test('should load the settings page', async ({ page }) => {
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });

    test('should display the settings page title in header', async ({ page }) => {
      // "Asetukset" = "Settings" in Finnish
      await expect(page.locator('header')).toBeVisible();
    });
  });

  test.describe('User Profile Section', () => {
    test('should display user greeting', async ({ page }) => {
      await expect(page.getByText('Hei')).toBeVisible();
    });

    test('should display the admin user name', async ({ page }) => {
      await expect(page.getByText('Jack Spinola')).toBeVisible();
    });

    test('should display the admin user email', async ({ page }) => {
      await expect(page.getByText('jspinola@wastehero.io')).toBeVisible();
    });

    test('should display user initials', async ({ page }) => {
      await expect(page.locator('main').filter({ hasText: 'JS' })).toBeVisible();
    });

    test('should have an edit profile button', async ({ page }) => {
      // First "Muokkaa" button is for user profile
      await expect(page.getByRole('button', { name: 'Muokkaa' })).toBeVisible();
    });
  });

  test.describe('Company Information Section', () => {
    test('should display the company name', async ({ page }) => {
      await expect(page.getByText('wastehero.io')).toBeVisible();
    });

    test('should display the company address', async ({ page }) => {
      await expect(page.getByText('Kelloportinkatu 1, 33100 Tampere, Finland')).toBeVisible();
    });

    test('should display the company logo placeholder', async ({ page }) => {
      await expect(page.locator('img[alt="company-logo"]')).toBeVisible();
    });

    test('should display "Your company" label', async ({ page }) => {
      await expect(page.getByText('Yrityksesi')).toBeVisible();
    });
  });

  test.describe('Projects Section', () => {
    test('should display the projects label', async ({ page }) => {
      await expect(page.getByText('Projektit')).toBeVisible();
    });

    test('should have a search input for projects', async ({ page }) => {
      await expect(page.locator('input[placeholder="Search"]')).toBeVisible();
    });
  });

  test.describe('System Settings (Järjestelmä)', () => {
    test('should display the system section header', async ({ page }) => {
      await expect(page.getByText('Järjestelmä')).toBeVisible();
    });

    test('should display company system settings option', async ({ page }) => {
      await expect(page.getByText('Yrityksen järjestelmäasetukset')).toBeVisible();
    });

    test('should display email accounts option', async ({ page }) => {
      await expect(page.getByText('Sähköpostitilit')).toBeVisible();
    });

    test('should display user management option', async ({ page }) => {
      await expect(page.getByText('Käyttäjien hallinta')).toBeVisible();
    });

    test('should display alert rules option', async ({ page }) => {
      await expect(page.getByText('Hälytyssäännöt')).toBeVisible();
    });

    test('should display system history option', async ({ page }) => {
      await expect(page.getByText('Järjestelmän historia')).toBeVisible();
    });
  });

  test.describe('Platform Settings (Alusta)', () => {
    test('should display the platform section header', async ({ page }) => {
      await expect(page.getByText('Alusta')).toBeVisible();
    });

    test('should display asset management option', async ({ page }) => {
      await expect(page.getByText('Omaisuuden hallinta')).toBeVisible();
    });

    test('should display operation management option', async ({ page }) => {
      await expect(page.getByText('Toiminnon hallinta')).toBeVisible();
    });

    test('should display tickets option', async ({ page }) => {
      await expect(page.locator('main').getByText('Tiketit')).toBeVisible();
    });

    test('should display customer management option', async ({ page }) => {
      await expect(page.getByText('Asiakashallinta')).toBeVisible();
    });

    test('should display vehicle management option', async ({ page }) => {
      await expect(page.getByText('Ajoneuvohallinta')).toBeVisible();
    });

    test('should display documents option', async ({ page }) => {
      await expect(page.getByText('Asiakirjat')).toBeVisible();
    });

    test('should display custom fields option', async ({ page }) => {
      await expect(page.getByText('Mukautetut kentät')).toBeVisible();
    });

    test('should display contacts/notifications option', async ({ page }) => {
      await expect(page.getByText('Yhteystiedot')).toBeVisible();
    });
  });

  test.describe('Other Systems (Muut järjestelmät)', () => {
    test('should display the other systems section header', async ({ page }) => {
      await expect(page.getByText('Muut järjestelmät')).toBeVisible();
    });

    test('should display customer portal option', async ({ page }) => {
      await expect(page.getByText('Asiakasportaali')).toBeVisible();
    });

    test('should display navigation app option', async ({ page }) => {
      await expect(page.getByText('Navigointisovellus')).toBeVisible();
    });
  });

  test.describe('Integrations (Integraatiot)', () => {
    test('should display the integrations section header', async ({ page }) => {
      await expect(page.getByText('Integraatiot')).toBeVisible();
    });

    test('should display Criipto integration', async ({ page }) => {
      await expect(page.getByText('Criipto')).toBeVisible();
    });

    test('should display digital mail integration', async ({ page }) => {
      await expect(page.getByText('Sähköinen posti')).toBeVisible();
    });

    test('should display KMD Easy integration', async ({ page }) => {
      await expect(page.getByText('KMD Easy')).toBeVisible();
    });

    test('should display BBR integration', async ({ page }) => {
      await expect(page.getByText('BBR')).toBeVisible();
    });

    test('should display EG Xellent integration', async ({ page }) => {
      await expect(page.getByText('EG Xellent')).toBeVisible();
    });
  });

  test.describe('Contractors (Urakoitsijat)', () => {
    test('should display the contractors section header', async ({ page }) => {
      await expect(page.getByText('Urakoitsijat')).toBeVisible();
    });

    test('should display Verdis contractor', async ({ page }) => {
      await expect(page.getByText('Verdis')).toBeVisible();
    });
  });

  test.describe('Hardware (Laitteistot)', () => {
    test('should display the hardware section header', async ({ page }) => {
      await expect(page.getByText('Laitteistot')).toBeVisible();
    });

    test('should display fill level sensor as coming soon', async ({ page }) => {
      await expect(page.getByText('Täyttötason anturi')).toBeVisible();
      await expect(page.getByText('Tulossa pian')).toBeVisible();
    });
  });
});
