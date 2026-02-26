/**
 * Page Object Model for Contacts Page (Playwright)
 * URL: /app/customer-management/contacts
 * Navigation: Customers (sidebar) -> Contacts (submenu)
 */
import { Page, expect } from '@playwright/test';

export class ContactsPage {
  // Selectors
  private readonly searchInput = 'input[placeholder="Search"]';
  private readonly table = 'table';
  private readonly tableRows = 'table tbody tr';

  constructor(private readonly page: Page) {}

  // Navigation
  async visit(): Promise<this> {
    await this.page.goto('/app/customer-management/contacts');
    return this;
  }

  async navigateFromDashboard(): Promise<this> {
    await this.page.goto('/app/dashboard');
    await this.page.waitForTimeout(2000);
    await this.page.getByText('Customers').click({ force: true });
    await this.page.waitForTimeout(1000);
    await this.page.getByText('Contacts').click({ force: true });
    await this.page.waitForTimeout(2000);
    await expect(this.page).toHaveURL(/\/customer-management\/contacts/);
    return this;
  }

  // Actions
  async search(text: string): Promise<this> {
    await this.page.locator(this.searchInput).fill(text);
    await this.page.waitForTimeout(1000); // Wait for debounce/filter
    return this;
  }

  async clearSearch(): Promise<this> {
    await this.page.locator(this.searchInput).fill('');
    await this.page.waitForTimeout(500);
    return this;
  }

  async clickResetAll(): Promise<this> {
    await this.page.getByRole('button', { name: 'Reset all' }).click();
    await this.page.waitForTimeout(500);
    return this;
  }

  async clickActionDropdown(): Promise<this> {
    await this.page.getByRole('button', { name: 'Action' }).click();
    return this;
  }

  async selectFirstRow(): Promise<this> {
    await this.page.locator(this.tableRows).first().locator('input[type="checkbox"]').check();
    return this;
  }

  async clickViewOnFirstRow(): Promise<this> {
    await this.page.locator(this.tableRows).first().getByRole('button', { name: 'View' }).click();
    return this;
  }

  // Assertions
  async shouldShowSearchInput(): Promise<this> {
    await expect(this.page.locator(this.searchInput)).toBeVisible();
    await expect(this.page.locator(this.searchInput)).toBeEnabled();
    return this;
  }

  async shouldHaveSearchValue(value: string): Promise<this> {
    await expect(this.page.locator(this.searchInput)).toHaveValue(value);
    return this;
  }

  async shouldShowTable(): Promise<this> {
    await expect(this.page.locator(this.table)).toBeVisible();
    return this;
  }

  async shouldContainInTable(text: string): Promise<this> {
    await expect(this.page.locator('table tbody')).toContainText(text);
    return this;
  }

  async shouldHaveRowCount(count: number): Promise<this> {
    await expect(this.page.locator(this.tableRows)).toHaveCount(count);
    return this;
  }

  async shouldHaveRowCountGreaterThan(count: number): Promise<this> {
    const rowCount = await this.page.locator(this.tableRows).count();
    expect(rowCount).toBeGreaterThan(count);
    return this;
  }

  async shouldShowNoData(): Promise<this> {
    const tbody = this.page.locator('table tbody');
    const text = await tbody.textContent();
    const rowCount = await tbody.locator('tr').count();
    expect(
      rowCount === 0 || (text ?? '').includes('No data') || (text ?? '').includes('No results')
    ).toBeTruthy();
    return this;
  }

  async shouldShowResetButton(): Promise<this> {
    await expect(this.page.getByRole('button', { name: 'Reset all' })).toBeVisible();
    return this;
  }

  async shouldShowPagination(): Promise<this> {
    await expect(this.page.getByText('/ page')).toBeVisible();
    return this;
  }

  async shouldShowActionDropdown(): Promise<this> {
    await expect(this.page.getByRole('button', { name: 'Action' })).toBeVisible();
    return this;
  }

  // Helpers
  async getRowCount(): Promise<number> {
    return await this.page.locator(this.tableRows).count();
  }

  async getSearchInputValue(): Promise<string> {
    return await this.page.locator(this.searchInput).inputValue();
  }
}
