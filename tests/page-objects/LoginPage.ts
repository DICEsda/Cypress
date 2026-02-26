/**
 * Page Object Model for Login Page (Playwright)
 * URL: / or /login
 *
 * Real selectors verified against live staging app (2026-02-17).
 * The WasteHero login page has NO data-testid attributes.
 */
import { Page, expect } from '@playwright/test';

export class LoginPage {
  // Selectors - verified against live staging DOM
  private readonly usernameInput = 'input[placeholder="Username"]';
  private readonly passwordInput = 'input[placeholder="Password"]';
  private readonly loginButton = 'Log in';

  constructor(private readonly page: Page) {}

  // Actions
  async visit(): Promise<this> {
    await this.page.goto('/');
    return this;
  }

  async fillEmail(email: string): Promise<this> {
    await this.page.locator(this.usernameInput).fill(email);
    return this;
  }

  async fillPassword(password: string): Promise<this> {
    await this.page.locator(this.passwordInput).fill(password);
    return this;
  }

  async clickLogin(): Promise<this> {
    await this.page.getByRole('button', { name: this.loginButton }).click();
    return this;
  }

  async login(email: string, password: string): Promise<this> {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.clickLogin();
    return this;
  }

  // Assertions

  async shouldShowUsernameInput(): Promise<this> {
    await expect(this.page.locator(this.usernameInput)).toBeVisible();
    return this;
  }

  async shouldShowPasswordInput(): Promise<this> {
    await expect(this.page.locator(this.passwordInput)).toBeVisible();
    return this;
  }

  async shouldShowLoginButton(): Promise<this> {
    await expect(this.page.getByRole('button', { name: this.loginButton })).toBeVisible();
    return this;
  }

  async shouldBeOnLoginPage(): Promise<this> {
    const url = this.page.url();
    expect(url.endsWith('/') || url.includes('/login')).toBeTruthy();
    return this;
  }

  async shouldRedirectToDashboard(): Promise<this> {
    await expect(this.page).toHaveURL(/\/app\/dashboard/, { timeout: 15000 });
    return this;
  }

  async shouldNotBeOnLoginPage(): Promise<this> {
    await expect(this.page).not.toHaveURL(/\/login/, { timeout: 15000 });
    return this;
  }

  async shouldBeLoggedIn(): Promise<this> {
    await expect(this.page).toHaveURL(/\/app\//, { timeout: 15000 });
    return this;
  }

  async shouldShowStayOnLoginAfterInvalidAttempt(): Promise<this> {
    // After invalid login, URL remains on login page
    // Use a short timeout since invalid login response is fast
    await this.page.waitForTimeout(2000);
    const url = this.page.url();
    expect(url.endsWith('/') || url.includes('/login') || !url.includes('/app/')).toBeTruthy();
    return this;
  }

  async shouldShowLogo(): Promise<this> {
    await expect(this.page.locator('img').first()).toBeVisible();
    return this;
  }
}
