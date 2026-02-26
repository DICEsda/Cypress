import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/LoginPage';

/**
 * FR-001: User Authentication - Login
 *
 * Tests user login functionality for WasteHero application including:
 * - Login page renders correctly
 * - Valid credentials login (admin user)
 * - Invalid credentials handling
 * - Form validation (empty fields)
 * - Session persistence after reload
 * - Login flow with redirect verification
 * - Environment safety check
 *
 * All selectors verified against live staging DOM (2026-02-17).
 * No data-testid attributes exist — uses placeholder text and button text selectors.
 *
 * Migrated from: cypress/e2e/authentication/FR-001-login.cy.ts
 *
 * @tags @critical @authentication @smoke
 */

// Override storageState — these tests verify unauthenticated behavior
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('FR-001: User Login - WasteHero', () => {
  let loginPage: LoginPage;
  let testEmail: string;
  let testPassword: string;

  test.beforeAll(() => {
    // Load credentials from environment variables
    testEmail = process.env.TEST_ADMIN_EMAIL || '';
    testPassword = process.env.TEST_ADMIN_PASSWORD || '';

    // Verify environment variables are set
    expect(testEmail, 'TEST_ADMIN_EMAIL not set in .env file').toBeTruthy();
    expect(testPassword, 'TEST_ADMIN_PASSWORD not set in .env file').toBeTruthy();
  });

  test.beforeEach(async ({ page, context }) => {
    // Clear sessions so each test starts fresh
    await context.clearCookies();
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    loginPage = new LoginPage(page);
  });

  test.describe('Login Page Rendering', () => {
    test('should display the login form elements', async () => {
      // Arrange
      await loginPage.visit();

      // Assert - all form elements present
      await loginPage.shouldShowUsernameInput();
      await loginPage.shouldShowPasswordInput();
      await loginPage.shouldShowLoginButton();
    });

    test('should have empty inputs by default', async ({ page }) => {
      // Arrange
      await loginPage.visit();

      // Assert
      await expect(page.locator('input[placeholder="Username"]')).toHaveValue('');
      await expect(page.locator('input[placeholder="Password"]')).toHaveValue('');
    });
  });

  test.describe('Valid Login', () => {
    test('should successfully login with valid admin credentials', async () => {
      // Arrange
      await loginPage.visit();

      // Act
      await loginPage.login(testEmail, testPassword);

      // Assert - redirected to dashboard
      await loginPage.shouldRedirectToDashboard();
      await loginPage.shouldBeLoggedIn();
    });

    test('should persist session after page reload', async ({ page }) => {
      // Arrange - login first
      await loginPage.visit();
      await loginPage.login(testEmail, testPassword);
      await loginPage.shouldBeLoggedIn();

      // Act - reload the page
      await page.reload();

      // Assert - still logged in
      await loginPage.shouldBeLoggedIn();
      expect(page.url()).toContain('/app/');
    });

    test('should show the global layout after login', async ({ page }) => {
      // Arrange & Act
      await loginPage.visit();
      await loginPage.login(testEmail, testPassword);
      await loginPage.shouldBeLoggedIn();

      // Assert - header elements visible
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('img[alt="Waste logo icon"]')).toBeVisible();
      await expect(page.locator('button[aria-label="Collapse sidebar"]')).toBeVisible();

      // Assert - sidebar menu visible
      await expect(page.locator('[role="menu"]')).toBeVisible();
      const menuItems = page.locator('[role="menuitem"]');
      await expect(menuItems).toHaveCount(await menuItems.count());
      expect(await menuItems.count()).toBeGreaterThanOrEqual(6);
    });

    test('should login and access dashboard via redirect', async ({ page }) => {
      // Act - login via standard flow (replaces cy.session() test)
      await loginPage.visit();
      await loginPage.fillEmail(testEmail);
      await loginPage.fillPassword(testPassword);
      await loginPage.clickLogin();

      // Wait for redirect to /app/
      await expect(page).toHaveURL(/\/app\//, { timeout: 15000 });

      // Assert - visit dashboard, should be accessible
      await page.goto('/app/dashboard');
      expect(page.url()).toContain('/app/dashboard');
    });
  });

  test.describe('Invalid Login', () => {
    test('should stay on login page with invalid email', async () => {
      // Arrange
      await loginPage.visit();

      // Act
      await loginPage.login('invalid.email@nonexistent.com', testPassword);

      // Assert - stays on login page (no redirect to /app/)
      await loginPage.shouldShowStayOnLoginAfterInvalidAttempt();
    });

    test('should stay on login page with invalid password', async () => {
      // Arrange
      await loginPage.visit();

      // Act
      await loginPage.login(testEmail, 'WrongPassword123!');

      // Assert - stays on login page
      await loginPage.shouldShowStayOnLoginAfterInvalidAttempt();
    });

    test('should stay on login page with both invalid credentials', async () => {
      // Arrange
      await loginPage.visit();

      // Act
      await loginPage.login('fake@fake.com', 'TotallyWrong!');

      // Assert - stays on login page
      await loginPage.shouldShowStayOnLoginAfterInvalidAttempt();
    });
  });

  test.describe('Form Validation', () => {
    test('should not submit with empty email', async () => {
      // Arrange
      await loginPage.visit();

      // Act - only fill password
      await loginPage.fillPassword(testPassword);
      await loginPage.clickLogin();

      // Assert - stays on login page
      await loginPage.shouldShowStayOnLoginAfterInvalidAttempt();
    });

    test('should not submit with empty password', async () => {
      // Arrange
      await loginPage.visit();

      // Act - only fill email
      await loginPage.fillEmail(testEmail);
      await loginPage.clickLogin();

      // Assert - stays on login page
      await loginPage.shouldShowStayOnLoginAfterInvalidAttempt();
    });

    test('should not submit with both fields empty', async () => {
      // Arrange
      await loginPage.visit();

      // Act - click login with nothing filled
      await loginPage.clickLogin();

      // Assert - stays on login page
      await loginPage.shouldShowStayOnLoginAfterInvalidAttempt();
    });
  });

  test.describe('Security', () => {
    test('should be testing on staging environment', () => {
      const baseUrl = test.info().project.use.baseURL || '';

      // Must include 'staging' in URL
      expect(baseUrl).toContain('staging');

      // Must NOT be production
      expect(baseUrl).not.toBe('https://app.wastehero.io');
    });

    test('should not expose password in the URL after login attempt', async ({ page }) => {
      // Arrange
      await loginPage.visit();

      // Act
      await loginPage.login(testEmail, testPassword);

      // Assert - password not in URL
      const url = page.url();
      expect(url).not.toContain(testPassword);
      expect(url).not.toContain(encodeURIComponent(testPassword));
    });

    test('should redirect unauthenticated users to login', async ({ page }) => {
      // Act - try to visit an authenticated page without login
      await page.goto('/app/dashboard');

      // Assert - should be redirected to login
      await expect(async () => {
        const url = page.url();
        expect(url.includes('/login') || url.endsWith('/')).toBeTruthy();
      }).toPass({ timeout: 10000 });
    });
  });
});
