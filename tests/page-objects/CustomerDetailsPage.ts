/**
 * Page Object Model for Customer Details Page (Playwright)
 * URL: /app/customer-management/contacts/id/{ID}/details
 * Navigation: Contacts -> Customer Row -> Details Tab
 *
 * Covers all 6 sub-tabs:
 *   Basic, Communication, Payment, Addresses, Schedules & Changes, Others
 */
import { Page, Locator, expect } from '@playwright/test';

export class CustomerDetailsPage {
  // --- Top-level navigation tabs ---
  private readonly detailsTab = 'Details';

  // --- Sub-tab labels ---
  private readonly basicTabLabel = 'Basic';
  private readonly communicationTabLabel = 'Communication';
  private readonly paymentTabLabel = 'Payment';
  private readonly addressesTabLabel = 'Addresses';
  private readonly schedulesTabLabel = 'Schedules & Changes';
  private readonly othersTabLabel = 'Others';

  // --- Shared action buttons ---
  private readonly editButton = 'edit Edit';
  private readonly saveButton = 'save Save';
  private readonly cancelButton = 'close Cancel';
  private readonly deleteButton = 'delete Delete';

  // --- Communication selectors ---
  private readonly phoneInput = 'input[placeholder="+46 8 123 45 67"]';
  private readonly emailInput = 'input[placeholder="email@example.com"]';

  // --- Schedules & Changes selectors ---
  private readonly scheduleNewChangeButton = 'plus Schedule New Change';

  constructor(private readonly page: Page) {}

  // =====================
  // Navigation
  // =====================

  async navigateToCustomer(customerId: string): Promise<this> {
    await this.page.goto(`/app/customer-management/contacts/id/${customerId}/details`);
    await expect(this.page).toHaveURL(
      new RegExp(`/customer-management/contacts/id/${customerId}/details`)
    );
    return this;
  }

  async clickDetailsTab(): Promise<this> {
    await this.page.getByRole('tab', { name: this.detailsTab }).click();
    return this;
  }

  async clickBasicTab(): Promise<this> {
    await this.page.getByRole('tab', { name: this.basicTabLabel }).click();
    return this;
  }

  async clickCommunicationTab(): Promise<this> {
    await this.page.getByRole('tab', { name: this.communicationTabLabel }).click();
    return this;
  }

  async clickPaymentTab(): Promise<this> {
    await this.page.getByRole('tab', { name: this.paymentTabLabel }).click();
    return this;
  }

  async clickAddressesTab(): Promise<this> {
    await this.page.getByRole('tab', { name: this.addressesTabLabel }).click();
    return this;
  }

  async clickSchedulesTab(): Promise<this> {
    await this.page.getByRole('tab', { name: this.schedulesTabLabel }).click();
    return this;
  }

  async clickOthersTab(): Promise<this> {
    await this.page.getByRole('tab', { name: this.othersTabLabel }).click();
    return this;
  }

  // =====================
  // Shared Actions
  // =====================

  async clickEdit(): Promise<this> {
    await this.page.getByRole('button', { name: this.editButton }).first().click();
    return this;
  }

  async clickSave(): Promise<this> {
    await this.page.getByRole('button', { name: this.saveButton }).click();
    return this;
  }

  async clickCancel(): Promise<this> {
    await this.page.getByRole('button', { name: this.cancelButton }).click();
    return this;
  }

  // =====================
  // Basic Tab — Assertions
  // =====================

  async shouldShowBasicInformation(): Promise<this> {
    await expect(
      this.page.getByRole('heading', { name: 'Basic Information', level: 4 })
    ).toBeVisible();
    return this;
  }

  async shouldShowField(label: string): Promise<this> {
    await expect(this.page.getByText(label)).toBeVisible();
    return this;
  }

  async shouldShowCustomerName(): Promise<this> {
    await this.shouldShowField('Customer Name');
    return this;
  }

  async shouldShowCustomerType(): Promise<this> {
    await this.shouldShowField('Customer Type');
    return this;
  }

  async shouldShowCustomerFunctions(): Promise<this> {
    await this.shouldShowField('Customer Functions');
    return this;
  }

  async shouldShowServiceResponsibility(): Promise<this> {
    await this.shouldShowField('Service Responsibility');
    return this;
  }

  async shouldShowIndustryClassification(): Promise<this> {
    await this.shouldShowField('Industry Classification');
    return this;
  }

  async shouldShowIssuingCountry(): Promise<this> {
    await this.shouldShowField('Issuing Country');
    return this;
  }

  async shouldShowPersonalIdentificationNumber(): Promise<this> {
    await this.shouldShowField('Personal Identification Number');
    return this;
  }

  async shouldShowMaskedPIN(): Promise<this> {
    await expect(this.page.getByText('******')).toBeVisible();
    return this;
  }

  async shouldShowPreferredCommunicationMethod(): Promise<this> {
    await this.shouldShowField('Preferred Communication Method');
    return this;
  }

  async shouldShowEditButton(): Promise<this> {
    await expect(this.page.getByRole('button', { name: this.editButton }).first()).toBeVisible();
    return this;
  }

  // =====================
  // Basic Tab — Edit Mode
  // =====================

  async shouldBeInEditMode(): Promise<this> {
    await expect(this.page.getByRole('button', { name: this.saveButton })).toBeVisible();
    await expect(this.page.getByRole('button', { name: this.cancelButton })).toBeVisible();
    return this;
  }

  async shouldBeInViewMode(): Promise<this> {
    await expect(this.page.getByRole('button', { name: this.editButton }).first()).toBeVisible();
    return this;
  }

  // =====================
  // Communication Tab — Assertions
  // =====================

  async shouldShowCommunicationHeading(): Promise<this> {
    await expect(this.page.getByRole('heading', { name: 'Communication', level: 4 })).toBeVisible();
    return this;
  }

  async shouldShowPhoneNumberField(): Promise<this> {
    await expect(this.page.locator(this.phoneInput)).toBeVisible();
    return this;
  }

  async shouldShowEmailField(): Promise<this> {
    await expect(this.page.locator(this.emailInput)).toBeVisible();
    return this;
  }

  async shouldShowPrimaryCheckbox(): Promise<this> {
    await expect(this.page.getByRole('checkbox', { name: 'Primary' }).first()).toBeVisible();
    return this;
  }

  async shouldShowBillingCheckbox(): Promise<this> {
    await expect(this.page.getByRole('checkbox', { name: 'Billing' })).toBeVisible();
    return this;
  }

  async shouldShowPhoneFieldDisabled(): Promise<this> {
    await expect(this.page.locator(this.phoneInput)).toBeDisabled();
    return this;
  }

  // =====================
  // Payment Tab — Assertions
  // =====================

  async shouldShowPaymentHeading(): Promise<this> {
    await expect(this.page.getByRole('heading', { name: 'Payment', level: 4 })).toBeVisible();
    return this;
  }

  async shouldShowInvoicingChannelsHeading(): Promise<this> {
    await expect(
      this.page.getByRole('heading', {
        name: 'Invoicing Channels',
        level: 3,
      })
    ).toBeVisible();
    return this;
  }

  async shouldShowBillingRestrictionsHeading(): Promise<this> {
    await expect(
      this.page.getByRole('heading', {
        name: 'Billing Restrictions & References',
        level: 3,
      })
    ).toBeVisible();
    return this;
  }

  async shouldShowInvoicingMethod(): Promise<this> {
    await this.shouldShowField('Invoicing Method');
    return this;
  }

  async shouldShowBillingRhythm(): Promise<this> {
    await this.shouldShowField('Billing Rhythm');
    return this;
  }

  async shouldShowProductSalesRestriction(): Promise<this> {
    await this.shouldShowField('Product Sales Restriction');
    return this;
  }

  async shouldShowOfficialPaymentDecision(): Promise<this> {
    await this.shouldShowField('Official Payment Decision');
    return this;
  }

  async shouldShowInvoiceReference(): Promise<this> {
    await this.shouldShowField('Invoice Reference');
    return this;
  }

  async shouldShowRestrictionDetails(): Promise<this> {
    await this.shouldShowField('Restriction Details');
    return this;
  }

  // =====================
  // Addresses Tab — Assertions
  // =====================

  async shouldShowAddressesHeading(): Promise<this> {
    await expect(
      this.page.getByRole('heading', {
        name: 'Customer Addresses',
        level: 4,
      })
    ).toBeVisible();
    return this;
  }

  async shouldShowAddressType(type: string): Promise<this> {
    await expect(this.page.getByText(type).first()).toBeVisible();
    return this;
  }

  async shouldShowPrimaryBadge(): Promise<this> {
    await expect(this.page.getByText('Primary')).toBeVisible();
    return this;
  }

  async shouldShowAddressText(text: string): Promise<this> {
    await expect(this.page.getByText(text)).toBeVisible();
    return this;
  }

  // =====================
  // Schedules & Changes Tab — Assertions
  // =====================

  async shouldShowDataTimeline(): Promise<this> {
    await expect(this.page.getByText('Data Timeline')).toBeVisible();
    return this;
  }

  async shouldShowScheduleNewChangeButton(): Promise<this> {
    await expect(
      this.page.getByRole('button', {
        name: this.scheduleNewChangeButton,
      })
    ).toBeVisible();
    return this;
  }

  async shouldShowStatusBadge(status: 'APPLIED' | 'FAILED' | 'CANCELLED'): Promise<this> {
    await expect(this.page.getByText(status)).toBeVisible();
    return this;
  }

  async clickExpandFirstChange(): Promise<this> {
    await this.page.locator('[aria-label="Expand"]').first().click();
    return this;
  }

  // =====================
  // Others Tab — Assertions
  // =====================

  async shouldShowOthersHeading(): Promise<this> {
    await expect(this.page.getByRole('heading', { name: 'Others', level: 4 })).toBeVisible();
    return this;
  }

  async shouldShowNonDisclosureCheckbox(): Promise<this> {
    await expect(
      this.page.getByRole('checkbox', {
        name: /Non-disclosure Restriction/,
      })
    ).toBeVisible();
    return this;
  }

  async shouldShowDataDisclosureCheckbox(): Promise<this> {
    await expect(
      this.page.getByRole('checkbox', {
        name: /Data Disclosure Restriction/,
      })
    ).toBeVisible();
    return this;
  }

  async shouldShowBlockMarketingCheckbox(): Promise<this> {
    await expect(
      this.page.getByRole('checkbox', {
        name: /Block direct marketing/,
      })
    ).toBeVisible();
    return this;
  }

  async toggleCheckbox(name: RegExp): Promise<this> {
    await this.page.getByRole('checkbox', { name }).click();
    return this;
  }

  async shouldShowSaveButton(): Promise<this> {
    await expect(this.page.getByRole('button', { name: this.saveButton })).toBeVisible();
    return this;
  }
}
