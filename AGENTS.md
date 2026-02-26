# AGENTS.md - Finance Tracker Playwright Testing Guide

This document provides coding guidelines and conventions for AI agents working on this Playwright E2E testing project.

---

## 🚀 Commands

### Installation

```bash
npm install
```

### Running Tests

```bash
# Open Playwright UI mode (interactive)
npm run test:ui

# Run all tests (headless)
npm test

# Run tests in specific browser
npm run test:chrome
npm run test:firefox
npm run test:edge

# Run tests with browser visible
npm run test:headed

# Run a single test file
npm run test:spec "tests/authentication/FR-001-login.spec.ts"

# Run tests by tag
npm run test:smoke      # Run smoke tests
npm run test:critical   # Run critical tests
npm run test:regression # Run regression tests

# Debug tests (Playwright Inspector)
npm run test:debug

# Show HTML report
npm run report:show
```

### Linting & Formatting

```bash
# Run ESLint
npm run lint

# Fix ESLint issues automatically
npm run lint:fix

# Format all files with Prettier
npm run format

# Check formatting without modifying files
npm run format:check

# TypeScript type checking
npm run type-check
```

---

## 📁 Project Structure

```
tests/
├── auth.setup.ts                    # Authentication setup project
├── authentication/                  # FR-001 to FR-009
├── FR-020/                          # FR-020 customer search tests
├── PD-042/                          # PD-042 category management
├── dashboard/                       # Dashboard & analytics
├── tickets/, operations/, fleet/    # Other feature areas
├── assets/, customers/, settings/
├── page-objects/                    # Page Object Models
├── fixtures/                        # Test data + monitoring fixture
lib/
├── types/                           # TypeScript type definitions
├── reporters/                       # Custom reporter, error classifier, uploaders
├── helpers/                         # Auth navigation helpers
scripts/                             # Report generation scripts
```

---

## 📝 Code Style Guidelines

### File Naming Conventions

- **Test files**: `FR-{ID}-{description}.spec.ts` (e.g., `FR-020-add-transaction.spec.ts`)
- **Page Objects**: `PascalCase.ts` (e.g., `LoginPage.ts`, `DashboardPage.ts`)
- **Helper files**: `camelCase.ts` (e.g., `dataGenerators.ts`, `apiHelpers.ts`)
- **Fixtures**: `camelCase.json` (e.g., `testData.json`, `mockResponses.json`)

### Import Organization

Always organize imports in this order:

1. Playwright test imports
2. Page Objects (relative paths)
3. Helpers and utilities
4. Fixtures and test data

Example:

```typescript
import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/LoginPage';
import { DashboardPage } from '../page-objects/DashboardPage';
import { navigateToContacts } from '../../lib/helpers/auth';
```

### TypeScript Guidelines

- **Always use strict typing** - avoid `any` unless absolutely necessary
- **Explicit return types** for functions
- **Interface over type** for object shapes
- **Const assertions** for test data when appropriate
- **Use Playwright types**: `Page`, `Locator`, `BrowserContext`, `expect`

Example:

```typescript
import { Page, Locator } from '@playwright/test';

interface Transaction {
  amount: number;
  category: string;
  type: 'income' | 'expense';
}

const createTransaction = async (page: Page, data: Transaction): Promise<void> => {
  await page.locator('[data-testid="amount"]').fill(data.amount.toString());
};
```

### Test Structure

Use the **Arrange-Act-Assert (AAA)** pattern with `async/await`:

```typescript
test('should add transaction successfully', async ({ page }) => {
  // Arrange - Setup test data and preconditions
  const transaction = { amount: 50, category: 'Groceries', description: '[TEST] Weekly' };

  // Act - Perform the action being tested
  await transactionPage.addTransaction(transaction);

  // Assert - Verify expected outcomes
  await transactionPage.shouldShowSuccessMessage();
  await transactionPage.shouldDisplayTransaction(transaction);
});
```

### Selectors

- **Prefer role-based locators** for accessibility and stability
- **Use `data-testid` attributes** as a reliable fallback
- **Use placeholder/label text** for form inputs
- Avoid CSS classes and IDs that may change

Example:

```typescript
// Best - role-based
page.getByRole('button', { name: 'Log in' });

// Good - data-testid
page.locator('[data-testid="login-button"]');

// Good - placeholder
page.locator('input[placeholder="Username"]');

// Good - text-based
page.getByText('Submit');

// Avoid
page.locator('.btn-primary'); // CSS classes can change
page.locator('#loginBtn'); // IDs may not be unique
```

### Naming Conventions

- **Test descriptions**: Use clear, descriptive language starting with "should"
- **Variables**: `camelCase` (e.g., `transactionPage`, `userData`)
- **Classes**: `PascalCase` (e.g., `LoginPage`, `TransactionHelper`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `MAX_RETRIES`, `DEFAULT_TIMEOUT`)
- **Private class members**: Prefix with `private readonly` for selectors

Example:

```typescript
import { Page } from '@playwright/test';

export class LoginPage {
  private readonly emailInput = '[data-testid="email"]';

  constructor(private readonly page: Page) {}

  async fillEmail(email: string) {
    await this.page.locator(this.emailInput).fill(email);
  }
}
```

### Error Handling & Assertions

- **Use Playwright built-in assertions** - they auto-retry
- **Chain assertions** when verifying multiple conditions
- **Use `test.step()`** for step grouping in reports

Example:

```typescript
// Good - Clear assertions with auto-retry
await expect(page.locator('[data-testid="balance"]')).toBeVisible();
await expect(page.locator('[data-testid="balance"]')).toContainText('$1,234.56');

// Good - Using test.step for grouping
await test.step('Verify balance is displayed', async () => {
  await expect(page.locator('[data-testid="balance"]')).toBeVisible();
  await expect(page.locator('[data-testid="balance"]')).toContainText('$1,234.56');
});
```

### Formatting Rules (Prettier)

- **Semicolons**: Always use
- **Quotes**: Single quotes for strings
- **Line length**: Max 100 characters
- **Trailing commas**: ES5 style
- **Indentation**: 2 spaces (no tabs)
- **Arrow function parens**: Always include

---

## 🏗️ Page Object Model Pattern

Create reusable page objects for each page. All methods must be `async` and accept a `Page` instance via the constructor:

```typescript
import { Page, expect } from '@playwright/test';

export class TransactionPage {
  // Selectors as private readonly properties
  private readonly addBtn = '[data-testid="add-transaction"]';

  constructor(private readonly page: Page) {}

  // Actions - async methods
  async clickAdd() {
    await this.page.locator(this.addBtn).click();
    return this;
  }

  // Assertions - prefix with 'should'
  async shouldShowTransaction(amount: string) {
    await expect(this.page.getByText(amount)).toBeVisible();
    return this;
  }
}
```

---

## 🧪 Test Organization

### Test Suite Structure

```typescript
import { test, expect } from '@playwright/test';

test.describe('FR-XXX: Feature Name', () => {
  test.beforeEach(async ({ page }) => {
    // Common setup for all tests
  });

  test.describe('Happy Path', () => {
    test('should perform main functionality', async ({ page }) => {});
  });

  test.describe('Edge Cases', () => {
    test('should handle edge case 1', async ({ page }) => {});
  });

  test.describe('Error Handling', () => {
    test('should show error for invalid input', async ({ page }) => {});
  });

  test.describe('Regression: Related Features', () => {
    test('should not break feature X', async ({ page }) => {});
  });
});
```

### Test Tags

Use `@tag` annotations in test titles or `test.describe` for filtering:

- `@critical` - Must pass before deployment
- `@smoke` - Quick validation tests (5-10 min)
- `@regression` - Full test suite
- `@{feature}` - Feature-specific (e.g., @authentication, @transactions)

Run tagged tests with: `npx playwright test --grep @smoke`

---

## 🔧 Fixtures & Authentication

### Authentication with `storageState`

Playwright uses `storageState` to cache authentication across tests. The setup is defined in `tests/auth.setup.ts` and referenced in `playwright.config.ts`:

```typescript
// tests/auth.setup.ts
import { test as setup, expect } from '@playwright/test';

setup('authenticate', async ({ page }) => {
  await page.goto('/login');
  await page.locator('[data-testid="email"]').fill(process.env.TEST_USER_EMAIL!);
  await page.locator('[data-testid="password"]').fill(process.env.TEST_USER_PASSWORD!);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/dashboard/);

  // Save signed-in state
  await page.context().storageState({ path: '.auth/user.json' });
});
```

### Custom Fixtures

Extend the base `test` object with custom fixtures for reusable setup:

```typescript
import { test as base, Page } from '@playwright/test';
import { LoginPage } from './page-objects/LoginPage';

type MyFixtures = {
  loginPage: LoginPage;
};

export const test = base.extend<MyFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
});

export { expect } from '@playwright/test';
```

---

## 🔐 Security & Safety Best Practices

### Protecting Credentials

- **NEVER hardcode** email, passwords, or API keys in test files
- **USE environment variables**: Store credentials in `.env` file (gitignored)
- **ACCESS via `process.env`**: `process.env.TEST_USER_EMAIL`
- **CREATE .env from template**: Copy `.env.example` to `.env` and fill in values
- **USE test-specific accounts**: Never use personal or production accounts

### Protecting the Application

- **NEVER test on production** - Always use staging/test environment
- **PREFIX test data**: Use `[TEST]` in descriptions to identify test data
- **IMPLEMENT cleanup**: Delete test data after each test
- **USE API mocking**: When possible, use `page.route()` to mock responses
- **VERIFY environment**: Check baseUrl before running destructive tests

### Example Secure Pattern

```typescript
// ✅ GOOD
test.describe('Login Test', () => {
  test('should login securely', async ({ page }) => {
    const email = process.env.TEST_USER_EMAIL!;
    const password = process.env.TEST_USER_PASSWORD!;
    await page.goto('/login');
    await page.locator('[data-testid="email"]').fill(email);
    await page.locator('[data-testid="password"]').fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();
  });
});

// ❌ BAD - Never do this!
// await page.locator('[data-testid="email"]').fill('myemail@test.com');
```

**See SECURITY.md for comprehensive security guidelines**

---

## 📊 Best Practices

1. **Keep tests independent** - Each test should run in isolation
2. **Use fixtures** for test data - Avoid hardcoding values
3. **Implement Page Objects** - Keep tests DRY and maintainable
4. **Tag appropriately** - Enable filtered test runs with `--grep`
5. **Write descriptive test names** - Make failures easy to diagnose
6. **Use `storageState`** for authentication - Faster test execution
7. **Avoid `page.waitForTimeout(ms)`** - Use proper assertions instead
8. **Use `test.step()`** for step grouping in reports
9. **Use Playwright Trace Viewer** for debugging failed tests
10. **Take screenshots on failure** - Already configured in `playwright.config.ts`
11. **Never commit credentials** - Use `.env` files and `process.env`
12. **Always test on staging** - Never run tests against production

---

## 🎯 Testing Functional Requirements

Map each FR to a test file:

- Create one test file per FR: `FR-{ID}-{description}.spec.ts`
- Group related FRs in feature folders
- Include regression tests for interdependent features
- Maintain traceability matrix (spreadsheet/doc) for coverage tracking

---

## 📚 Resources

- Playwright Docs: https://playwright.dev
- TypeScript Guide: https://www.typescriptlang.org/docs/
- This project's structure follows Playwright best practices for enterprise E2E testing
