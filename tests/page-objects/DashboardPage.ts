/**
 * Page Object Model for Dashboard Page (Playwright)
 * URL: /app/dashboard
 *
 * The dashboard embeds a Metabase iframe with analytics widgets.
 * All selectors verified against live staging DOM (2026-02-17).
 */
import { Page, expect } from '@playwright/test';

export class DashboardPage {
  // Selectors - real selectors from live staging app
  private readonly metabaseIframe = 'iframe';
  private readonly headerBar = 'header';
  private readonly mainContent = 'main';
  private readonly logo = 'img[alt="Waste logo icon"]';
  private readonly collapseButton = 'button[aria-label="Collapse sidebar"]';
  private readonly sidebarMenu = '[role="menu"]';

  constructor(private readonly page: Page) {}

  // Actions
  async visit(): Promise<this> {
    await this.page.goto('/app/dashboard');
    await expect(this.page).toHaveURL(/\/app\/dashboard/);
    return this;
  }

  // Assertions
  async shouldBeVisible(): Promise<this> {
    await expect(this.page.locator(this.headerBar)).toBeVisible();
    await expect(this.page.locator(this.mainContent)).toBeVisible();
    return this;
  }

  async shouldShowMetabaseEmbed(): Promise<this> {
    const iframe = this.page.locator(this.metabaseIframe);
    await expect(iframe).toBeAttached();
    await expect(iframe).toHaveAttribute('src', /metabase/);
    return this;
  }

  async shouldShowLogo(): Promise<this> {
    await expect(this.page.locator(this.logo)).toBeVisible();
    return this;
  }

  async shouldShowSidebar(): Promise<this> {
    await expect(this.page.locator(this.sidebarMenu)).toBeVisible();
    return this;
  }

  async shouldShowCollapseButton(): Promise<this> {
    await expect(this.page.locator(this.collapseButton)).toBeVisible();
    return this;
  }
}
