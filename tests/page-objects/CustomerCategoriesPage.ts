/**
 * Page Object Model for Customer Categories Management (Playwright)
 * URL: /app/customer-management/customer-categories
 * Navigation: Customers (sidebar) -> Customer Categories (submenu)
 *
 * Covers customer category CRUD, assignment to customers,
 * data transfer rules, billing logic, and reporting filters.
 */
import { Page, expect } from '@playwright/test';

export class CustomerCategoriesPage {
  // ── Selectors: Category List Page ──────────────────────────────
  private readonly categoryListTable = 'table';
  private readonly categoryListRows = 'table tbody tr';
  private readonly searchInput = 'input[placeholder="Search"]';

  // ── Selectors: Category Form / Modal ───────────────────────────
  private readonly categoryNameInput = '[data-testid="category-name"]';
  private readonly categoryDescriptionInput = '[data-testid="category-description"]';

  // ── Selectors: Customer Profile – Category Assignment ──────────
  private readonly categoryMultiSelect = '[data-testid="customer-category-select"]';
  private readonly categoryChip = '[data-testid="category-chip"]';
  private readonly categoryDropdownOption = '[data-testid="category-option"]';
  private readonly removeCategoryIcon = '[data-testid="remove-category"]';

  // ── Selectors: Data Transfer & Weighbridge ─────────────────────
  private readonly weighbridgeTransferToggle = '[data-testid="weighbridge-transfer"]';
  private readonly syncStatusIndicator = '[data-testid="sync-status"]';
  private readonly businessIdField = '[data-testid="business-id"]';

  // ── Selectors: Billing ─────────────────────────────────────────
  private readonly billingRulesSection = '[data-testid="billing-rules"]';
  private readonly invoiceTypeDropdown = '[data-testid="invoice-type"]';
  private readonly billingAlertBanner = '[data-testid="billing-alert"]';
  private readonly annualBillingTotal = '[data-testid="annual-billing-total"]';

  // ── Selectors: Product Offering ────────────────────────────────
  private readonly serviceOptionsSection = '[data-testid="service-options"]';

  // ── Selectors: Reporting & Filters ─────────────────────────────
  private readonly reportCategoryFilter = '[data-testid="report-category-filter"]';
  private readonly reportTable = '[data-testid="report-table"]';
  private readonly reportTableRows = '[data-testid="report-table"] tbody tr';

  constructor(private readonly page: Page) {}

  // ═══════════════════════════════════════════════════════════════
  // Navigation
  // ═══════════════════════════════════════════════════════════════

  async visit(): Promise<this> {
    await this.page.goto('/app/customer-management/customer-categories');
    return this;
  }

  async visitCustomerProfile(customerId: string): Promise<this> {
    await this.page.goto(`/app/customer-management/contacts/${customerId}`);
    return this;
  }

  async visitBillingSection(customerId: string): Promise<this> {
    await this.page.goto(`/app/customer-management/contacts/${customerId}/billing`);
    return this;
  }

  async visitReports(): Promise<this> {
    await this.page.goto('/app/reports');
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Actions: Category List
  // ═══════════════════════════════════════════════════════════════

  async clickAddCategory(): Promise<this> {
    await this.page.getByRole('button', { name: 'Add Category' }).click();
    return this;
  }

  async searchCategories(text: string): Promise<this> {
    await this.page.locator(this.searchInput).fill(text);
    await expect(this.page.locator(this.categoryListTable)).toBeVisible();
    return this;
  }

  async clickCategoryRow(categoryName: string): Promise<this> {
    await this.page.locator(this.categoryListRows).filter({ hasText: categoryName }).click();
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Actions: Category Form
  // ═══════════════════════════════════════════════════════════════

  async fillCategoryName(name: string): Promise<this> {
    await this.page.locator(this.categoryNameInput).fill(name);
    return this;
  }

  async fillCategoryDescription(description: string): Promise<this> {
    await this.page.locator(this.categoryDescriptionInput).fill(description);
    return this;
  }

  async saveCategory(): Promise<this> {
    await this.page.getByRole('button', { name: 'Save' }).click();
    await expect(this.page.getByText('successfully')).toBeVisible();
    return this;
  }

  async cancelCategoryForm(): Promise<this> {
    await this.page.getByRole('button', { name: 'Cancel' }).click();
    return this;
  }

  async deleteCategory(): Promise<this> {
    await this.page.getByRole('button', { name: 'Delete' }).click();
    return this;
  }

  async confirmDelete(): Promise<this> {
    await this.page.getByRole('button', { name: 'Confirm' }).click();
    await expect(this.page.getByText('successfully')).toBeVisible();
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Actions: Category Assignment on Customer Profile
  // ═══════════════════════════════════════════════════════════════

  async openCategorySelector(): Promise<this> {
    await this.page.locator(this.categoryMultiSelect).click();
    return this;
  }

  async selectCategory(categoryName: string): Promise<this> {
    await this.page.locator(this.categoryMultiSelect).click();
    await this.page.locator(this.categoryDropdownOption).filter({ hasText: categoryName }).click();
    return this;
  }

  async removeCategory(categoryName: string): Promise<this> {
    await this.page
      .locator(this.categoryChip)
      .filter({ hasText: categoryName })
      .locator(this.removeCategoryIcon)
      .click();
    return this;
  }

  async saveCustomerProfile(): Promise<this> {
    await this.page.getByRole('button', { name: 'Save' }).click();
    await expect(this.page.getByText('successfully')).toBeVisible();
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Actions: Reporting Filters
  // ═══════════════════════════════════════════════════════════════

  async selectReportCategoryFilter(categoryName: string): Promise<this> {
    await this.page.locator(this.reportCategoryFilter).click();
    await this.page.getByText(categoryName).click();
    await expect(this.page.locator(this.reportTable)).toBeVisible();
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Category List
  // ═══════════════════════════════════════════════════════════════

  async shouldShowCategoryList(): Promise<this> {
    await expect(this.page.locator(this.categoryListTable)).toBeVisible();
    return this;
  }

  async shouldShowAddCategoryButton(): Promise<this> {
    await expect(this.page.getByRole('button', { name: 'Add Category' })).toBeVisible();
    return this;
  }

  async shouldContainCategory(categoryName: string): Promise<this> {
    await expect(this.page.locator(this.categoryListTable)).toContainText(categoryName);
    return this;
  }

  async shouldNotContainCategory(categoryName: string): Promise<this> {
    await expect(this.page.locator(this.categoryListTable)).not.toContainText(categoryName);
    return this;
  }

  async shouldHaveCategoryCount(count: number): Promise<this> {
    await expect(this.page.locator(this.categoryListRows)).toHaveCount(count);
    return this;
  }

  async shouldHaveCategoryCountGreaterThan(count: number): Promise<this> {
    const rowCount = await this.page.locator(this.categoryListRows).count();
    expect(rowCount).toBeGreaterThan(count);
    return this;
  }

  async shouldShowCategoryColumns(): Promise<this> {
    await expect(this.page.locator('table thead')).toContainText('Name');
    await expect(this.page.locator('table thead')).toContainText('Description');
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Default Types
  // ═══════════════════════════════════════════════════════════════

  async shouldHaveDefaultCategoryPropertyCollection(): Promise<this> {
    await expect(this.page.locator(this.categoryListTable)).toContainText('Property Collection');
    return this;
  }

  async shouldHaveDefaultCategoryWasteReception(): Promise<this> {
    await expect(this.page.locator(this.categoryListTable)).toContainText('Waste Reception');
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Category Assignment on Customer Profile
  // ═══════════════════════════════════════════════════════════════

  async shouldShowCategorySelector(): Promise<this> {
    await expect(this.page.locator(this.categoryMultiSelect)).toBeVisible();
    return this;
  }

  async shouldHaveAssignedCategory(categoryName: string): Promise<this> {
    await expect(this.page.locator(this.categoryChip)).toContainText(categoryName);
    return this;
  }

  async shouldNotHaveAssignedCategory(categoryName: string): Promise<this> {
    await expect(this.page.locator(this.categoryChip)).not.toContainText(categoryName);
    return this;
  }

  async shouldHaveMultipleCategories(count: number): Promise<this> {
    await expect(this.page.locator(this.categoryChip)).toHaveCount(count);
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Data Transfer / Weighbridge
  // ═══════════════════════════════════════════════════════════════

  async shouldShowWeighbridgeTransferEnabled(): Promise<this> {
    await expect(this.page.locator(this.weighbridgeTransferToggle)).toBeChecked();
    return this;
  }

  async shouldShowWeighbridgeTransferDisabled(): Promise<this> {
    await expect(this.page.locator(this.weighbridgeTransferToggle)).not.toBeChecked();
    return this;
  }

  async shouldShowSyncStatusActive(): Promise<this> {
    await expect(this.page.locator(this.syncStatusIndicator)).toContainText('Synced');
    return this;
  }

  async shouldShowBusinessIdField(): Promise<this> {
    await expect(this.page.locator(this.businessIdField)).toBeVisible();
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Billing
  // ═══════════════════════════════════════════════════════════════

  async shouldShowBillingRulesSection(): Promise<this> {
    await expect(this.page.locator(this.billingRulesSection)).toBeVisible();
    return this;
  }

  async shouldShowBillingAlert(): Promise<this> {
    await expect(this.page.locator(this.billingAlertBanner)).toBeVisible();
    return this;
  }

  async shouldShowAnnualBillingTotal(): Promise<this> {
    await expect(this.page.locator(this.annualBillingTotal)).toBeVisible();
    return this;
  }

  async shouldShowInvoiceTypeDropdown(): Promise<this> {
    await expect(this.page.locator(this.invoiceTypeDropdown)).toBeVisible();
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Product Offering
  // ═══════════════════════════════════════════════════════════════

  async shouldShowServiceOptions(): Promise<this> {
    await expect(this.page.locator(this.serviceOptionsSection)).toBeVisible();
    return this;
  }

  async shouldShowServiceOption(serviceName: string): Promise<this> {
    await expect(this.page.locator(this.serviceOptionsSection)).toContainText(serviceName);
    return this;
  }

  async shouldNotShowServiceOption(serviceName: string): Promise<this> {
    await expect(this.page.locator(this.serviceOptionsSection)).not.toContainText(serviceName);
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Reporting
  // ═══════════════════════════════════════════════════════════════

  async shouldShowReportCategoryFilter(): Promise<this> {
    await expect(this.page.locator(this.reportCategoryFilter)).toBeVisible();
    return this;
  }

  async shouldShowReportTable(): Promise<this> {
    await expect(this.page.locator(this.reportTable)).toBeVisible();
    return this;
  }

  async shouldShowReportRows(): Promise<this> {
    const count = await this.page.locator(this.reportTableRows).count();
    expect(count).toBeGreaterThan(0);
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Access Control
  // ═══════════════════════════════════════════════════════════════

  async shouldShowAccessDenied(): Promise<this> {
    await expect(this.page.getByText('Access Denied')).toBeVisible();
    return this;
  }

  async shouldShowAdminControls(): Promise<this> {
    await expect(this.page.getByRole('button', { name: 'Add Category' })).toBeVisible();
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Assertions: Success / Error Messages
  // ═══════════════════════════════════════════════════════════════

  async shouldShowSuccessMessage(): Promise<this> {
    await expect(this.page.getByText('successfully')).toBeVisible();
    return this;
  }

  async shouldShowErrorMessage(message?: string): Promise<this> {
    if (message) {
      await expect(this.page.getByText(message)).toBeVisible();
    } else {
      await expect(
        this.page.locator('[role="alert"], .notification-error, .toast-error')
      ).toBeVisible();
    }
    return this;
  }

  // ═══════════════════════════════════════════════════════════════
  // Helpers
  // ═══════════════════════════════════════════════════════════════

  async getCategoryCount(): Promise<number> {
    return await this.page.locator(this.categoryListRows).count();
  }

  async getAssignedCategoryCount(): Promise<number> {
    return await this.page.locator(this.categoryChip).count();
  }
}
