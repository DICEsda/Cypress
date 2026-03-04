# Cypress to Playwright Migration Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fully replace the Cypress E2E testing framework with Playwright, migrating all 36 test files, 4 page objects, the custom reporting pipeline (Google Sheets + Drive + HTML), and CI/CD workflow.

**Architecture:** Playwright replaces Cypress as the test runner. Authentication uses Playwright's `storageState` (replaces `cy.session`). Page Objects become Playwright-native classes accepting `Page` instances. The custom reporting pipeline (test-context, step-logger, error-classifier, Google Sheets/Drive upload, HTML report) is reimplemented using Playwright's custom reporter API. Fixtures replace Cypress custom commands.

**Tech Stack:** Playwright `@playwright/test`, TypeScript, Node.js 18+, Google APIs (`googleapis`), GitHub Actions

---

## Migration Scope Summary

| Component            | Cypress (Current)          | Playwright (Target)               | Files                  |
| -------------------- | -------------------------- | --------------------------------- | ---------------------- |
| Test Runner          | `cypress@13.17`            | `@playwright/test`                | `playwright.config.ts` |
| Test Files           | 36 `.cy.ts` files          | 36 `.spec.ts` files               | `tests/`               |
| Page Objects         | 4 classes using `cy.*`     | 4 classes using `Page`            | `tests/page-objects/`  |
| Auth Helper          | `cy.session()`             | `storageState` + setup project    | `tests/auth.setup.ts`  |
| Custom Commands      | `commands.ts` (7 commands) | Playwright fixtures               | `tests/fixtures/`      |
| Test Context         | Singleton class            | Custom reporter                   | `lib/reporters/`       |
| Step Logger          | Command interceptor        | `test.step()` + reporter          | `lib/reporters/`       |
| Error Classifier     | Plugin analyzing contexts  | Same logic, new inputs            | `lib/reporters/`       |
| Google Sheets Upload | Mochawesome-based          | Playwright JSON-based             | `scripts/`             |
| HTML Report          | Custom generator           | Custom generator (updated inputs) | `scripts/`             |
| CI/CD                | `cypress-io/github-action` | `npx playwright install && test`  | `.github/workflows/`   |

---

## Cypress-to-Playwright API Translation Reference

This table covers every Cypress pattern found in the codebase and its Playwright equivalent. Refer back to this during implementation.

| Cypress                                  | Playwright                                                          | Notes                                 |
| ---------------------------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| `cy.visit('/path')`                      | `await page.goto('/path')`                                          |                                       |
| `cy.get('selector')`                     | `page.locator('selector')`                                          | No await for locator creation         |
| `cy.get('sel').click()`                  | `await page.locator('sel').click()`                                 |                                       |
| `cy.get('sel').type('text')`             | `await page.locator('sel').fill('text')`                            | `fill` clears first, unlike `type`    |
| `cy.get('sel').clear()`                  | `await page.locator('sel').clear()`                                 |                                       |
| `cy.get('sel').clear().type('t')`        | `await page.locator('sel').fill('t')`                               | `fill` = clear + type                 |
| `cy.contains('button', 'Log in')`        | `page.getByRole('button', { name: 'Log in' })`                      | Prefer role-based selectors           |
| `cy.contains('text')`                    | `page.getByText('text')`                                            |                                       |
| `.should('be.visible')`                  | `await expect(loc).toBeVisible()`                                   |                                       |
| `.should('not.be.visible')`              | `await expect(loc).not.toBeVisible()`                               |                                       |
| `.should('contain', 'text')`             | `await expect(loc).toContainText('text')`                           |                                       |
| `.should('not.contain', 'text')`         | `await expect(loc).not.toContainText('text')`                       |                                       |
| `.should('have.value', 'v')`             | `await expect(loc).toHaveValue('v')`                                |                                       |
| `.should('have.length', n)`              | `await expect(loc).toHaveCount(n)`                                  |                                       |
| `.should('have.length.gt', n)`           | `const count = await loc.count(); expect(count).toBeGreaterThan(n)` | No built-in `.toHaveCountGreaterThan` |
| `.should('be.enabled')`                  | `await expect(loc).toBeEnabled()`                                   |                                       |
| `.should('not.be.disabled')`             | `await expect(loc).toBeEnabled()`                                   | Same as above                         |
| `.should('be.checked')`                  | `await expect(loc).toBeChecked()`                                   |                                       |
| `.should('have.attr', 'src')`            | `await expect(loc).toHaveAttribute('src', /pattern/)`               |                                       |
| `cy.url().should('include', '/path')`    | `await expect(page).toHaveURL(/\/path/)`                            | Regex or string                       |
| `cy.url({ timeout: 15000 }).should(...)` | `await expect(page).toHaveURL(/pattern/, { timeout: 15000 })`       |                                       |
| `cy.reload()`                            | `await page.reload()`                                               |                                       |
| `cy.wait(2000)`                          | `await page.waitForTimeout(2000)`                                   | Discouraged; prefer waitFor\*         |
| `cy.intercept(pattern)`                  | `await page.route(pattern, handler)`                                |                                       |
| `cy.wait('@alias')`                      | `await page.waitForResponse(url)`                                   |                                       |
| `cy.session([key], fn, opts)`            | `storageState` file + setup project                                 | Global auth pattern                   |
| `cy.clearCookies()`                      | `await context.clearCookies()`                                      |                                       |
| `cy.clearLocalStorage()`                 | `await page.evaluate(() => localStorage.clear())`                   |                                       |
| `cy.screenshot('name')`                  | `await page.screenshot({ path: '...' })`                            |                                       |
| `cy.get('sel').find('child')`            | `page.locator('sel').locator('child')`                              | Chained locators                      |
| `cy.get('sel').first()`                  | `page.locator('sel').first()`                                       |                                       |
| `cy.get('sel').check()`                  | `await page.locator('sel').check()`                                 |                                       |
| `cy.get('sel').invoke('val')`            | `await page.locator('sel').inputValue()`                            |                                       |
| `cy.get('body').then($b => ...)`         | `const html = await page.locator('body').innerHTML()`               |                                       |
| `cy.writeFile(path, data)`               | `fs.writeFileSync(path, data)` (in reporter/fixture)                | Not browser-side                      |
| `cy.task('log', msg)`                    | `console.log(msg)`                                                  | Playwright runs in Node directly      |
| `cy.log('msg')`                          | `test.info().annotations.push(...)` or console                      |                                       |
| `Cypress.env('VAR')`                     | `process.env.VAR`                                                   | Direct env access in Playwright       |
| `Cypress.config('baseUrl')`              | Config accessed via `test.info().project.use.baseURL`               |                                       |
| `describe()` / `it()`                    | `test.describe()` / `test()`                                        |                                       |
| `beforeEach()`                           | `test.beforeEach()`                                                 |                                       |
| `before()`                               | `test.beforeAll()`                                                  |                                       |
| `afterEach()`                            | `test.afterEach()`                                                  |                                       |
| `context()` (Mocha)                      | `test.describe()`                                                   | Nested describes                      |
| `expect(x).to.include('y')`              | `expect(x).toContain('y')`                                          | Playwright/Jest-style                 |
| `expect(x).to.exist`                     | `expect(x).toBeTruthy()`                                            |                                       |
| `expect(x).to.be.true`                   | `expect(x).toBe(true)`                                              |                                       |

---

## New Directory Structure

```
project-root/
├── playwright.config.ts              # Playwright configuration (replaces cypress.config.ts)
├── package.json                      # Updated dependencies
├── tsconfig.json                     # Updated types
├── .env                              # Unchanged
├── .env.example                      # Updated variable names if needed
├── .eslintrc.json                    # Updated plugins
├── .prettierrc                       # Unchanged
├── .gitignore                        # Updated paths
│
├── tests/                            # All test files (replaces cypress/e2e/)
│   ├── auth.setup.ts                 # Authentication setup (replaces cy.session)
│   ├── authentication/
│   │   └── FR-001-login.spec.ts
│   ├── FR-020/
│   │   ├── FR-020-001.spec.ts
│   │   ├── ... (23 files)
│   │   └── README.md
│   ├── PD-042/
│   │   ├── PD-042-category-list-and-admin.spec.ts
│   │   ├── ... (5 files)
│   │   └── README.md
│   ├── dashboard/
│   │   └── dashboard-and-analytics.spec.ts
│   ├── tickets/
│   │   └── tickets.spec.ts
│   ├── operations/
│   │   └── operations.spec.ts
│   ├── fleet/
│   │   └── fleet.spec.ts
│   ├── assets/
│   │   └── assets.spec.ts
│   ├── customers/
│   │   └── customers.spec.ts
│   └── settings/
│       └── settings.spec.ts
│
├── tests/page-objects/               # Page Object Models (replaces cypress/support/page-objects/)
│   ├── LoginPage.ts
│   ├── DashboardPage.ts
│   ├── ContactsPage.ts
│   └── CustomerCategoriesPage.ts
│
├── tests/fixtures/                   # Test data JSON + monitoring fixture
│   ├── monitoring.ts                 # Console/network capture fixture
│   ├── testData.json
│   └── customerCategories.json
│
├── lib/                              # Shared utilities (replaces cypress/support/ + cypress/plugins/)
│   ├── types/
│   │   └── test-results.ts           # Type definitions (migrated as-is)
│   ├── reporters/
│   │   ├── test-context-reporter.ts  # Custom Playwright reporter
│   │   ├── error-classifier.ts       # Error classification (migrated)
│   │   ├── test-reporter.ts          # Result processor (adapted for Playwright JSON)
│   │   ├── sheets-uploader.ts        # Google Sheets upload (migrated)
│   │   └── drive-uploader.ts         # Google Drive upload (migrated)
│   └── helpers/
│       └── auth.ts                   # Auth utility functions (simplified)
│
├── scripts/                          # Report generation scripts (replaces cypress/scripts/)
│   ├── generate-report.ts
│   ├── upload-to-sheets.ts
│   ├── generate-html-report.ts
│   └── generate-artifact-urls.ts
│
├── playwright/                       # Playwright runtime artifacts
│   └── .auth/
│       └── user.json                 # Saved auth state (gitignored)
│
├── test-results/                     # Test output (gitignored)
│   ├── json/                         # Playwright JSON reporter output
│   ├── contexts/                     # Custom context JSONs
│   ├── videos/
│   └── screenshots/
│
├── .github/
│   └── workflows/
│       └── playwright-tests.yml      # Updated CI/CD
│
└── cypress/                          # DELETED after migration complete
```

---

## Task 1: Initialize Playwright and Update Dependencies

**Files:**

- Modify: `package.json`
- Create: `playwright.config.ts`
- Modify: `tsconfig.json`
- Modify: `.gitignore`
- Modify: `.eslintrc.json`
- Delete: `cypress.config.ts` (at end of migration)

**Step 1: Install Playwright and remove Cypress dependencies**

```bash
npm install -D @playwright/test
npx playwright install chromium firefox
npm uninstall cypress mochawesome mochawesome-merge eslint-plugin-cypress
```

**Step 2: Create `playwright.config.ts`**

```typescript
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  fullyParallel: false, // Sequential for stability against shared staging env
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1, // Single worker — tests share staging state
  timeout: 60_000, // Per-test timeout

  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/json/results.json' }],
    ['html', { open: 'never', outputFolder: 'test-results/html-report' }],
    ['./lib/reporters/test-context-reporter.ts'],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    viewport: { width: 1280, height: 720 },
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    video: 'on',
    trace: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },

  expect: {
    timeout: 10_000,
  },

  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json',
        launchOptions: {
          args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-dev-shm-usage'],
        },
      },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        storageState: 'playwright/.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'edge',
      use: {
        ...devices['Desktop Edge'],
        storageState: 'playwright/.auth/user.json',
        channel: 'msedge',
      },
      dependencies: ['setup'],
    },
  ],

  outputDir: 'test-results/artifacts',
});
```

**Step 3: Update `tsconfig.json`**

Replace `"types": ["cypress", "node"]` with `"types": ["node"]`. Update path aliases:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM"],
    "module": "ESNext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "types": ["node"],
    "baseUrl": ".",
    "paths": {
      "@fixtures/*": ["tests/fixtures/*"],
      "@pages/*": ["tests/page-objects/*"],
      "@lib/*": ["lib/*"]
    }
  },
  "include": ["tests/**/*.ts", "lib/**/*.ts", "scripts/**/*.ts", "playwright.config.ts"],
  "exclude": ["node_modules"]
}
```

**Step 4: Update `.gitignore`**

Add these entries, remove Cypress-specific ones:

```gitignore
# Playwright
playwright/.auth/
test-results/
playwright-report/

# Remove these Cypress lines:
# cypress/videos
# cypress/screenshots
# cypress/results
```

**Step 5: Update `.eslintrc.json`**

Remove `eslint-plugin-cypress` references:

```json
{
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "project": "./tsconfig.json",
    "ecmaVersion": 2020,
    "sourceType": "module"
  },
  "plugins": ["@typescript-eslint"],
  "extends": ["eslint:recommended", "plugin:@typescript-eslint/recommended", "prettier"],
  "rules": {
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }]
  },
  "env": {
    "node": true,
    "es2020": true
  }
}
```

**Step 6: Update `package.json` scripts**

```json
{
  "scripts": {
    "test": "npx playwright test --project=chromium",
    "test:all": "npx playwright test",
    "test:chrome": "npx playwright test --project=chromium",
    "test:firefox": "npx playwright test --project=firefox",
    "test:edge": "npx playwright test --project=edge",
    "test:headed": "npx playwright test --project=chromium --headed",
    "test:ui": "npx playwright test --ui",
    "test:spec": "npx playwright test",
    "test:smoke": "npx playwright test --grep @smoke",
    "test:critical": "npx playwright test --grep @critical",
    "test:regression": "npx playwright test --grep @regression",
    "test:pd042": "npx playwright test tests/PD-042/ --project=chromium",
    "test:pd042:html": "npm run test:pd042 || true && npm run report:full",
    "test:debug": "npx playwright test --debug",
    "report:show": "npx playwright show-report test-results/html-report",
    "sheets:generate": "npx tsx scripts/generate-report.ts",
    "sheets:upload": "npx tsx scripts/upload-to-sheets.ts",
    "sheets:artifacts": "npx tsx scripts/generate-artifact-urls.ts",
    "sheets:full": "npm run sheets:generate && npm run sheets:upload",
    "report:html": "npx tsx scripts/generate-html-report.ts",
    "report:full": "npm run sheets:generate && npm run report:html",
    "lint": "eslint . --ext .ts,.tsx",
    "lint:fix": "eslint . --ext .ts,.tsx --fix",
    "format": "prettier --write \"**/*.{ts,tsx,json,md}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,json,md}\"",
    "type-check": "tsc --noEmit"
  }
}
```

**Step 7: Verify Playwright installs and runs**

```bash
npx playwright test --version
```

Expected: Prints Playwright version without errors.

**Step 8: Commit**

```bash
git add -A
git commit -m "chore: initialize Playwright config and remove Cypress dependencies"
```

---

## Task 2: Create Authentication Setup

**Files:**

- Create: `tests/auth.setup.ts`
- Create: `lib/helpers/auth.ts`

**Step 1: Create `tests/auth.setup.ts`**

This replaces `cy.session()` and `loginAsAdmin()` / `loginWithSession()`.

```typescript
import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../playwright/.auth/user.json');

setup('authenticate as admin', async ({ page }) => {
  const email = process.env.TEST_ADMIN_EMAIL;
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be set in .env or environment');
  }

  // Navigate to login page
  await page.goto('/');

  // Fill credentials (WasteHero login uses placeholder-based inputs, no data-testid)
  await page.locator('input[placeholder="Username"]').fill(email);
  await page.locator('input[placeholder="Password"]').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();

  // Wait for redirect to app
  await expect(page).toHaveURL(/\/app\//, { timeout: 15_000 });

  // Save authenticated state
  await page.context().storageState({ path: authFile });
});
```

**Step 2: Create `lib/helpers/auth.ts`**

Simplified helper for navigation -- auth is now handled by the setup project.

```typescript
import { Page, expect } from '@playwright/test';

/**
 * Navigate to Contacts page (assumes already authenticated via storageState)
 */
export async function navigateToContacts(page: Page): Promise<void> {
  await page.goto('/app/customer-management/contacts');
  await expect(page).toHaveURL(/\/customer-management\/contacts/);
}

/**
 * Navigate to Customer Categories page
 */
export async function navigateToCustomerCategories(page: Page): Promise<void> {
  await page.goto('/app/customer-management/customer-categories');
  await expect(page).toHaveURL(/\/customer-management\/customer-categories/);
}

/**
 * Navigate to a specific customer profile
 */
export async function navigateToCustomerProfile(page: Page, customerId: string): Promise<void> {
  await page.goto(`/app/customer-management/contacts/${customerId}`);
  await expect(page).toHaveURL(new RegExp(`/customer-management/contacts/${customerId}`));
}

/**
 * Navigate to Reports page
 */
export async function navigateToReports(page: Page): Promise<void> {
  await page.goto('/app/reports');
  await expect(page).toHaveURL(/\/reports/);
}
```

**Step 3: Ensure `playwright/.auth/` directory exists and is gitignored**

```bash
mkdir -p playwright/.auth
```

**Step 4: Run the setup test to verify authentication works**

```bash
npx playwright test --project=setup
```

Expected: PASS -- `authenticate as admin` test passes, `playwright/.auth/user.json` is created.

**Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Playwright authentication setup with storageState"
```

---

## Task 3: Migrate Page Objects

**Files:**

- Create: `tests/page-objects/LoginPage.ts`
- Create: `tests/page-objects/DashboardPage.ts`
- Create: `tests/page-objects/ContactsPage.ts`
- Create: `tests/page-objects/CustomerCategoriesPage.ts`

All page objects change from using `cy.*` to accepting a Playwright `Page` instance.

**Key transformation pattern:**

```typescript
// BEFORE (Cypress)
export class SomePage {
  private readonly selector = 'input[placeholder="Search"]';
  search(text: string) {
    cy.get(this.selector).clear().type(text);
    return this;
  }
  shouldShowResults() {
    cy.get('table tbody tr').should('have.length.gt', 0);
    return this;
  }
}

// AFTER (Playwright)
import { Page, expect } from '@playwright/test';
export class SomePage {
  private readonly selector = 'input[placeholder="Search"]';
  constructor(private readonly page: Page) {}
  async search(text: string) {
    await this.page.locator(this.selector).fill(text);
    return this;
  }
  async shouldShowResults() {
    const rows = this.page.locator('table tbody tr');
    await expect(rows.first()).toBeVisible();
    return this;
  }
}
```

**Step 1: Create `tests/page-objects/LoginPage.ts`**

```typescript
import { Page, expect } from '@playwright/test';

export class LoginPage {
  private readonly usernameInput = 'input[placeholder="Username"]';
  private readonly passwordInput = 'input[placeholder="Password"]';

  constructor(private readonly page: Page) {}

  async visit() {
    await this.page.goto('/');
    return this;
  }

  async fillEmail(email: string) {
    await this.page.locator(this.usernameInput).fill(email);
    return this;
  }

  async fillPassword(password: string) {
    await this.page.locator(this.passwordInput).fill(password);
    return this;
  }

  async clickLogin() {
    await this.page.getByRole('button', { name: 'Log in' }).click();
    return this;
  }

  async login(email: string, password: string) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.clickLogin();
    return this;
  }

  // Assertions
  async shouldShowUsernameInput() {
    await expect(this.page.locator(this.usernameInput)).toBeVisible();
    return this;
  }

  async shouldShowPasswordInput() {
    await expect(this.page.locator(this.passwordInput)).toBeVisible();
    return this;
  }

  async shouldShowLoginButton() {
    await expect(this.page.getByRole('button', { name: 'Log in' })).toBeVisible();
    return this;
  }

  async shouldBeOnLoginPage() {
    const url = this.page.url();
    expect(url.endsWith('/') || url.includes('/login')).toBe(true);
    return this;
  }

  async shouldRedirectToDashboard() {
    await expect(this.page).toHaveURL(/\/app\/dashboard/, { timeout: 15_000 });
    return this;
  }

  async shouldBeLoggedIn() {
    await expect(this.page).toHaveURL(/\/app\//, { timeout: 15_000 });
    return this;
  }

  async shouldShowStayOnLoginAfterInvalidAttempt() {
    // After invalid login, URL should NOT redirect to /app/
    await this.page.waitForTimeout(3000);
    const url = this.page.url();
    expect(url.includes('/app/')).toBe(false);
    return this;
  }

  async shouldShowLogo() {
    await expect(this.page.locator('img').first()).toBeVisible();
    return this;
  }
}
```

**Step 2: Create `tests/page-objects/DashboardPage.ts`**

Apply the same transformation pattern. Accept `Page` in constructor, make all methods `async`, replace `cy.get()` with `page.locator()`, replace `.should('be.visible')` with `await expect(loc).toBeVisible()`.

**Step 3: Create `tests/page-objects/ContactsPage.ts`**

Apply the same transformation. Key notes:

- `cy.wait(1000)` becomes `await page.waitForTimeout(1000)` (keep same debounce waits for now)
- `cy.contains('button', 'Reset all')` becomes `page.getByRole('button', { name: 'Reset all' })`
- `cy.get(sel).then($rows => $rows.length)` becomes `await page.locator(sel).count()`
- `shouldShowNoData()`: use `page.locator('table tbody').textContent()` + assertion

**Step 4: Create `tests/page-objects/CustomerCategoriesPage.ts`**

Apply the same transformation to all ~434 lines. This is the largest POM.

**Step 5: Run type-check to verify all POMs compile**

```bash
npx tsc --noEmit
```

Expected: No TypeScript errors.

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: migrate all 4 page objects to Playwright"
```

---

## Task 4: Migrate Test Files -- Authentication (FR-001)

**Files:**

- Create: `tests/authentication/FR-001-login.spec.ts`

**Key transformation pattern for tests:**

```typescript
// BEFORE (Cypress)
describe('FR-001: User Login', () => {
  let loginPage: LoginPage;
  before(() => {
    loginPage = new LoginPage();
  });
  beforeEach(() => {
    cy.clearCookies();
  });
  it('should display login form', () => {
    loginPage.visit();
    loginPage.shouldShowUsernameInput();
  });
});

// AFTER (Playwright)
import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/LoginPage';

// Override storageState -- this test file tests unauthenticated behavior
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('FR-001: User Login - WasteHero', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.evaluate(() => localStorage.clear());
    loginPage = new LoginPage(page);
  });

  test.describe('Login Page Rendering', () => {
    test('should display the login form elements', async () => {
      await loginPage.visit();
      await loginPage.shouldShowUsernameInput();
      await loginPage.shouldShowPasswordInput();
      await loginPage.shouldShowLoginButton();
    });
  });
});
```

**Step 1: Create `tests/authentication/FR-001-login.spec.ts`**

Migrate all 13 tests in FR-001-login.cy.ts. Key notes:

- This test file tests **unauthenticated** behavior, so it should NOT use the storageState. Add `test.use({ storageState: { cookies: [], origins: [] } })` at the top to override.
- `cy.session()` test becomes a Playwright-native test that performs login and verifies the redirect
- `Cypress.config('baseUrl')` becomes `test.info().project.use.baseURL`
- `cy.url().then(url => expect(url)...)` becomes `const url = page.url(); expect(url)...`

**Step 2: Run the migrated test**

```bash
npx playwright test tests/authentication/FR-001-login.spec.ts --project=chromium
```

Expected: All tests pass (some may need selector adjustments).

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: migrate FR-001 login tests to Playwright"
```

---

## Task 5: Migrate Test Files -- FR-020 (23 files)

**Files:**

- Create: `tests/FR-020/FR-020-001.spec.ts` through `tests/FR-020/FR-020-023.spec.ts`
- Move: `cypress/e2e/FR-020/README.md` to `tests/FR-020/README.md`

**Key transformation pattern for FR-020 tests:**

```typescript
// BEFORE (Cypress)
import { ContactsPage } from '@support/page-objects/ContactsPage';
import { setupContactsTest } from '@support/helpers/authHelpers';

describe('FR-020-001: Search Input Display', () => {
  const contactsPage = new ContactsPage();
  beforeEach(() => {
    cy.stepLog('Setup: Login and navigate to Contacts page');
    setupContactsTest();
  });
  it('[FR020-TC-001] should display search input in toolbar', () => {
    cy.stepLog('Verify search input element is visible');
    contactsPage.shouldShowSearchInput();
  });
});

// AFTER (Playwright)
import { test, expect } from '@playwright/test';
import { ContactsPage } from '../page-objects/ContactsPage';
import { navigateToContacts } from '@lib/helpers/auth';

test.describe('FR-020-001: Search Input Display', () => {
  let contactsPage: ContactsPage;

  test.beforeEach(async ({ page }) => {
    contactsPage = new ContactsPage(page);
    await test.step('Setup: Login and navigate to Contacts page', async () => {
      await navigateToContacts(page);
    });
  });

  test('[FR020-TC-001] should display search input in toolbar', async ({ page }) => {
    await test.step('Verify search input element is visible', async () => {
      await contactsPage.shouldShowSearchInput();
    });
  });
});
```

**Step 1: Migrate all 23 FR-020 test files**

Apply the transformation pattern to each file. Key notes:

- `cy.stepLog('...')` becomes `await test.step('...', async () => { ... })` -- this is the Playwright equivalent for step logging
- `setupContactsTest()` becomes `await navigateToContacts(page)` (auth is pre-handled by storageState)
- For tests that are just a single assertion, the `test.step` wrapper is optional but preserves step reporting

**Step 2: Run all FR-020 tests**

```bash
npx playwright test tests/FR-020/ --project=chromium
```

Expected: All 23 tests pass.

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: migrate all 23 FR-020 tests to Playwright"
```

---

## Task 6: Migrate Test Files -- PD-042 (5 files)

**Files:**

- Create: `tests/PD-042/PD-042-category-list-and-admin.spec.ts`
- Create: `tests/PD-042/PD-042-category-assignment.spec.ts`
- Create: `tests/PD-042/PD-042-data-transfer-weighbridge.spec.ts`
- Create: `tests/PD-042/PD-042-billing-and-services.spec.ts`
- Create: `tests/PD-042/PD-042-reports-and-regression.spec.ts`
- Move: `cypress/e2e/PD-042/README.md` to `tests/PD-042/README.md`

**Step 1: Migrate all 5 PD-042 test files**

Same transformation pattern as Task 5. Replace:

- `setupCustomerCategoriesTest()` becomes `await navigateToCustomerCategories(page)`
- All `cy.stepLog()` becomes `test.step()`
- All POM instantiation takes `page` parameter

**Step 2: Run PD-042 tests**

```bash
npx playwright test tests/PD-042/ --project=chromium
```

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: migrate all 5 PD-042 tests to Playwright"
```

---

## Task 7: Migrate Test Files -- Remaining 7 Feature Area Tests

**Files:**

- Create: `tests/dashboard/dashboard-and-analytics.spec.ts`
- Create: `tests/tickets/tickets.spec.ts`
- Create: `tests/operations/operations.spec.ts`
- Create: `tests/fleet/fleet.spec.ts`
- Create: `tests/assets/assets.spec.ts`
- Create: `tests/customers/customers.spec.ts`
- Create: `tests/settings/settings.spec.ts`

**Step 1: Migrate all 7 remaining test files**

These tests follow simpler patterns (mostly `loginAsAdmin()` + direct `cy.visit` + assertions). Transform:

- `loginAsAdmin()` -- removed (storageState handles auth)
- `cy.visit('/app/dashboard')` becomes `await page.goto('/app/dashboard')`
- `cy.get('iframe').should('have.attr', 'src').and('include', 'metabase')` becomes `await expect(page.locator('iframe')).toHaveAttribute('src', /metabase/)`

**Step 2: Run all tests**

```bash
npx playwright test --project=chromium
```

Expected: All 36 test files pass.

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: migrate remaining 7 feature area tests to Playwright"
```

---

## Task 8: Migrate Type Definitions

**Files:**

- Create: `lib/types/test-results.ts`

**Step 1: Copy and adapt `cypress/support/types/test-results.ts` to `lib/types/test-results.ts`**

The type definitions are framework-agnostic except for `MochawesomeResult`, `MochawesomeSuite`, `MochawesomeTest` which need Playwright equivalents. Keep all shared types (`TestStep`, `ErrorClassification`, `ConsoleLog`, `NetworkRequest`, `TestContext`, `TestResult`, `SheetsRow`). Add new Playwright-specific types:

```typescript
/**
 * Playwright JSON report test object (replaces MochawesomeTest)
 */
export interface PlaywrightTestResult {
  title: string;
  titlePath: string[];
  projectName: string;
  location: { file: string; line: number; column: number };
  duration: number;
  status: 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';
  errors: Array<{ message: string; stack?: string }>;
  steps: Array<{ title: string; duration: number; error?: { message: string } }>;
  attachments: Array<{ name: string; contentType: string; path?: string; body?: string }>;
  annotations: Array<{ type: string; description?: string }>;
}

/**
 * Playwright JSON report suite (replaces MochawesomeSuite)
 */
export interface PlaywrightSuiteResult {
  title: string;
  file: string;
  specs: PlaywrightTestResult[];
  suites: PlaywrightSuiteResult[];
}

/**
 * Playwright JSON report root (replaces MochawesomeResult)
 */
export interface PlaywrightReport {
  config: Record<string, unknown>;
  suites: PlaywrightSuiteResult[];
  stats: {
    startTime: string;
    duration: number;
    expected: number;
    unexpected: number;
    flaky: number;
    skipped: number;
  };
}
```

**Step 2: Commit**

```bash
git add -A
git commit -m "feat: migrate type definitions with Playwright report types"
```

---

## Task 9: Build Custom Playwright Reporter (Replaces test-context + step-logger + e2e.ts hooks)

**Files:**

- Create: `lib/reporters/test-context-reporter.ts`
- Create: `tests/fixtures/monitoring.ts`

This is the most complex migration task. The current system uses:

1. A singleton `TestContextManager` (in-browser) that collects steps, console logs, network requests
2. A `step-logger` that intercepts Cypress commands and converts them to human-readable steps
3. `beforeEach`/`afterEach` hooks in `e2e.ts` that extract test IDs and save context JSONs

In Playwright, this is replaced with a **custom reporter** that runs in the Node.js process and receives test lifecycle events.

**Step 1: Create `lib/reporters/test-context-reporter.ts`**

```typescript
import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult as PwTestResult,
  FullResult,
} from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';
import type { TestContext, TestStep } from '../types/test-results';

const CONTEXTS_DIR = path.join(process.cwd(), 'test-results', 'contexts');

class TestContextReporter implements Reporter {
  onBegin(_config: FullConfig, _suite: Suite): void {
    if (!fs.existsSync(CONTEXTS_DIR)) {
      fs.mkdirSync(CONTEXTS_DIR, { recursive: true });
    }
  }

  onTestEnd(test: TestCase, result: PwTestResult): void {
    const testId = this.extractTestId(test);
    const startTime = result.startTime.getTime();
    const endTime = startTime + result.duration;

    // Build steps from Playwright's built-in step tracking
    const steps: TestStep[] = result.steps.map((step, index) => ({
      stepNumber: index + 1,
      description: step.title,
      timestamp: startTime + (step.duration || 0),
      source: 'auto' as const,
      isFailed: step.error ? true : undefined,
    }));

    const context: TestContext & { savedAt: string } = {
      testId,
      testTitle: test.title,
      startTime,
      endTime,
      steps,
      consoleLogs: [],
      networkRequests: [],
      screenshots: result.attachments
        .filter((a) => a.contentType.startsWith('image/'))
        .map((a) => a.path || ''),
      videoPath: result.attachments.find((a) => a.contentType === 'video/webm')?.path,
      retryCount: result.retry,
      savedAt: new Date().toISOString(),
    };

    // Extract collected data from test attachments
    for (const attachment of result.attachments) {
      if (attachment.name === 'console-logs' && attachment.body) {
        try {
          context.consoleLogs = JSON.parse(attachment.body.toString());
        } catch {
          /* ignore */
        }
      }
      if (attachment.name === 'network-requests' && attachment.body) {
        try {
          context.networkRequests = JSON.parse(attachment.body.toString());
        } catch {
          /* ignore */
        }
      }
      if (attachment.name === 'dom-state' && attachment.body) {
        context.domState = attachment.body.toString().substring(0, 5000);
      }
    }

    const fileName = testId || 'unknown';
    const outputPath = path.join(CONTEXTS_DIR, `${fileName}.json`);
    fs.writeFileSync(outputPath, JSON.stringify(context, null, 2));
  }

  onEnd(_result: FullResult): void {
    console.log(`\nTest contexts saved to: ${CONTEXTS_DIR}`);
  }

  private extractTestId(test: TestCase): string {
    const filePath = test.location.file;

    // Strategy 1: File path (e.g., FR-020-001.spec.ts)
    const fileMatch = filePath.match(/FR-(\d+)-(\d+)/);
    if (fileMatch) return `FR-${fileMatch[1]}-${fileMatch[2]}`;

    // Strategy 2: Test title bracket format [FR020-TC-015]
    const titleMatch = test.title.match(/\[FR(\d+)-TC-(\d+)\]/);
    if (titleMatch) {
      return `FR-${titleMatch[1].padStart(3, '0')}-${titleMatch[2].padStart(3, '0')}`;
    }

    // Strategy 3: Parent suite title
    const parentTitle = test.parent?.title || '';
    const suiteMatch = parentTitle.match(/FR-(\d+)-(\d+)/);
    if (suiteMatch) return `FR-${suiteMatch[1]}-${suiteMatch[2]}`;

    // Strategy 4: PD-042 format from file path
    const pdMatch = filePath.match(/PD-(\d+)/);
    if (pdMatch) {
      let hash = 0;
      for (let i = 0; i < test.title.length; i++) {
        hash = ((hash << 5) - hash + test.title.charCodeAt(i)) | 0;
      }
      return `PD-${pdMatch[1]}-${Math.abs(hash).toString(36).substring(0, 6)}`;
    }

    // Strategy 5: FR-XXX only + hash
    const frOnlyMatch = filePath.match(/FR-(\d+)/);
    if (frOnlyMatch) {
      let hash = 0;
      for (let i = 0; i < test.title.length; i++) {
        hash = ((hash << 5) - hash + test.title.charCodeAt(i)) | 0;
      }
      return `FR-${frOnlyMatch[1]}-${Math.abs(hash).toString(36).substring(0, 6)}`;
    }

    // Strategy 6: Use file basename + title hash
    const baseName = path.basename(filePath, '.spec.ts');
    let hash = 0;
    for (let i = 0; i < test.title.length; i++) {
      hash = ((hash << 5) - hash + test.title.charCodeAt(i)) | 0;
    }
    return `${baseName}-${Math.abs(hash).toString(36).substring(0, 6)}`;
  }
}

export default TestContextReporter;
```

**Step 2: Create `tests/fixtures/monitoring.ts`**

This is a shared test fixture that captures console logs and network requests during test execution and attaches them for the custom reporter.

```typescript
import { test as base } from '@playwright/test';
import type { ConsoleLog, NetworkRequest } from '@lib/types/test-results';

export const test = base.extend<{ captureMonitoring: void }>({
  captureMonitoring: [
    async ({ page }, use, testInfo) => {
      const consoleLogs: ConsoleLog[] = [];
      const networkRequests: NetworkRequest[] = [];

      // Capture console messages
      page.on('console', (msg) => {
        const type = msg.type() as ConsoleLog['type'];
        if (['log', 'error', 'warn', 'info', 'debug'].includes(type)) {
          consoleLogs.push({
            type,
            message: msg.text().substring(0, 500),
            timestamp: Date.now(),
          });
        }
      });

      // Capture network requests (XHR/Fetch only)
      page.on('requestfinished', async (request) => {
        const resourceType = request.resourceType();
        if (resourceType !== 'xhr' && resourceType !== 'fetch') return;
        const url = request.url();
        if (/sentry|mixpanel|google-analytics|hotjar|intercom/i.test(url)) return;

        const response = await request.response();
        const timing = request.timing();
        networkRequests.push({
          method: request.method(),
          url,
          status: response?.status() || 0,
          duration:
            timing.responseEnd > 0 ? Math.round(timing.responseEnd - timing.requestStart) : 0,
          timestamp: Date.now(),
        });
      });

      await use();

      // Attach data for the custom reporter
      await testInfo.attach('console-logs', {
        body: JSON.stringify(consoleLogs),
        contentType: 'application/json',
      });
      await testInfo.attach('network-requests', {
        body: JSON.stringify(networkRequests),
        contentType: 'application/json',
      });

      if (testInfo.status === 'failed') {
        try {
          const html = await page.locator('body').innerHTML();
          await testInfo.attach('dom-state', {
            body: html.substring(0, 5000),
            contentType: 'text/html',
          });
        } catch {
          /* page may be closed */
        }
      }
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
```

**Important:** Tests that need monitoring should import from `tests/fixtures/monitoring.ts` instead of `@playwright/test`:

```typescript
// Use this import to get console/network monitoring:
import { test, expect } from '../fixtures/monitoring';

// Instead of the default:
// import { test, expect } from '@playwright/test';
```

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: create custom Playwright reporter and monitoring fixture"
```

---

## Task 10: Migrate Error Classifier

**Files:**

- Create: `lib/reporters/error-classifier.ts`

**Step 1: Copy `cypress/plugins/error-classifier.ts` to `lib/reporters/error-classifier.ts`**

This file is framework-agnostic (it only reads `SavedTestContext` and an error string). The only change needed:

- Update the import path: `from '../support/types/test-results'` becomes `from '../types/test-results'`
- Remove the `__cypress` pattern from `isNoiseRequest()` (no longer relevant)

The `classifyError()` and `formatClassification()` functions remain unchanged.

**Step 2: Commit**

```bash
git add -A
git commit -m "feat: migrate error classifier to lib/reporters/"
```

---

## Task 11: Migrate Test Reporter (Mochawesome to Playwright JSON)

**Files:**

- Create: `lib/reporters/test-reporter.ts`

**Step 1: Adapt `cypress/plugins/test-reporter.ts` to `lib/reporters/test-reporter.ts`**

Key changes:

- Replace `loadMochawesomeResults()` with `loadPlaywrightResults()` that reads Playwright JSON output (`test-results/json/results.json`)
- Replace `MochawesomeResult` / `MochawesomeSuite` / `MochawesomeTest` parsing with `PlaywrightReport` / `PlaywrightSuiteResult` / `PlaywrightTestResult` parsing
- `loadTestContexts()` stays the same (reads from `test-results/contexts/`)
- `processResults()` is adapted to extract data from Playwright's JSON structure
- `groupByFr()` stays the same

Key Playwright JSON to Mochawesome field mappings:

- `mochawesomeTest.pass` becomes `playwrightTest.status === 'passed'`
- `mochawesomeTest.err.estack` becomes `playwrightTest.errors[0].stack`
- `mochawesomeTest.duration` becomes `playwrightTest.duration`
- `mochawesomeTest.fullTitle` becomes `playwrightTest.titlePath.join(' > ')`
- Suite file path becomes `playwrightSuite.file`

**Step 2: Commit**

```bash
git add -A
git commit -m "feat: migrate test reporter to process Playwright JSON output"
```

---

## Task 12: Migrate Report Generation Scripts

**Files:**

- Create: `scripts/generate-report.ts`
- Adapt: `scripts/upload-to-sheets.ts`
- Adapt: `scripts/generate-html-report.ts`
- Adapt: `scripts/generate-artifact-urls.ts`
- Move: `cypress/plugins/sheets-uploader.ts` to `lib/reporters/sheets-uploader.ts`
- Move: `cypress/plugins/drive-uploader.ts` to `lib/reporters/drive-uploader.ts`

**Step 1: Update `scripts/generate-report.ts`**

Change import paths from `../cypress/plugins/test-reporter` to `../lib/reporters/test-reporter`. Change directory constants:

- `MOCHAWESOME_DIR` becomes `PLAYWRIGHT_JSON = path.join(RESULTS_DIR, 'json/results.json')`
- `CONTEXTS_DIR` becomes `path.join(process.cwd(), 'test-results', 'contexts')`

**Step 2: Update `scripts/upload-to-sheets.ts`**

Change import paths. Input data structure is the same (`TestResult[]`), so the Sheets/Drive upload logic stays unchanged.

**Step 3: Update `scripts/generate-html-report.ts`**

Change import paths and input directory. The HTML template stays the same.

**Step 4: Update `scripts/generate-artifact-urls.ts`**

Update artifact paths for Playwright's output structure.

**Step 5: Move Google Sheets/Drive plugins**

- Copy `cypress/plugins/sheets-uploader.ts` to `lib/reporters/sheets-uploader.ts` (update import paths)
- Copy `cypress/plugins/drive-uploader.ts` to `lib/reporters/drive-uploader.ts` (update import paths)

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: migrate report generation scripts to Playwright output format"
```

---

## Task 13: Update CI/CD Workflow

**Files:**

- Create: `.github/workflows/playwright-tests.yml`
- Delete: `.github/workflows/cypress-tests.yml` (at end)

**Step 1: Create `.github/workflows/playwright-tests.yml`**

```yaml
name: Playwright E2E Tests - QA Automation

on:
  push:
    branches: [master, main, develop]
  pull_request:
    branches: [master, main, develop]
  schedule:
    - cron: '0 8 * * *'
  workflow_dispatch:

jobs:
  playwright-tests:
    runs-on: ubuntu-latest
    timeout-minutes: 30

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium

      - name: Run Playwright tests
        run: npx playwright test --project=chromium
        env:
          BASE_URL: ${{ secrets.BASE_URL }}
          TEST_ADMIN_EMAIL: ${{ secrets.TEST_ADMIN_EMAIL }}
          TEST_ADMIN_PASSWORD: ${{ secrets.TEST_ADMIN_PASSWORD }}
        continue-on-error: true

      - name: Generate artifact URLs
        if: always()
        run: npx tsx scripts/generate-artifact-urls.ts
        env:
          GITHUB_RUN_ID: ${{ github.run_id }}
          GITHUB_REPOSITORY: ${{ github.repository }}

      - name: Generate test report
        if: always()
        run: npx tsx scripts/generate-report.ts
        env:
          GITHUB_RUN_ID: ${{ github.run_id }}
          GITHUB_REPOSITORY: ${{ github.repository }}

      - name: Generate HTML report
        if: always()
        run: npx tsx scripts/generate-html-report.ts

      - name: Upload artifacts to Drive and results to Google Sheets
        if: always()
        continue-on-error: true
        run: npx tsx scripts/upload-to-sheets.ts
        env:
          GOOGLE_CREDENTIALS_JSON: ${{ secrets.GOOGLE_CREDENTIALS_JSON }}
          GOOGLE_SHEET_ID: ${{ secrets.GOOGLE_SHEET_ID }}
          GOOGLE_DRIVE_FOLDER_ID: ${{ secrets.GOOGLE_DRIVE_FOLDER_ID }}

      - name: Upload test artifacts
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-results-${{ github.run_id }}
          path: |
            test-results/
            playwright-report/
          retention-days: 30

      - name: Upload Playwright trace
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-traces-${{ github.run_id }}
          path: test-results/artifacts/
          retention-days: 7

      - name: Test Summary
        if: always()
        run: |
          echo "### Playwright Test Results" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          if [ -f "test-results/json/results.json" ]; then
            TOTAL=$(cat test-results/json/results.json | jq '.stats.expected + .stats.unexpected + .stats.flaky + .stats.skipped')
            PASSED=$(cat test-results/json/results.json | jq '.stats.expected')
            FAILED=$(cat test-results/json/results.json | jq '.stats.unexpected')
            echo "| Metric | Count |" >> $GITHUB_STEP_SUMMARY
            echo "|--------|-------|" >> $GITHUB_STEP_SUMMARY
            echo "| Total Tests | $TOTAL |" >> $GITHUB_STEP_SUMMARY
            echo "| Passed | $PASSED |" >> $GITHUB_STEP_SUMMARY
            echo "| Failed | $FAILED |" >> $GITHUB_STEP_SUMMARY
            echo "" >> $GITHUB_STEP_SUMMARY
          fi
          echo "Full results available in the uploaded artifacts" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          echo "[View Artifacts](${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }})" >> $GITHUB_STEP_SUMMARY
```

**Step 2: Commit**

```bash
git add -A
git commit -m "feat: add Playwright CI/CD workflow for GitHub Actions"
```

---

## Task 14: Move Fixture Data Files

**Files:**

- Move: `cypress/fixtures/testData.json` to `tests/fixtures/testData.json`
- Move: `cypress/fixtures/customerCategories.json` to `tests/fixtures/customerCategories.json`

In Playwright, fixture JSON files are loaded with `import` or `fs.readFileSync` (no `cy.fixture()` magic). Tests that use fixture data change from:

```typescript
// BEFORE
cy.fixture('testData').then((data) => { ... });

// AFTER
import testData from '../fixtures/testData.json';
// or
const testData = JSON.parse(fs.readFileSync('tests/fixtures/testData.json', 'utf-8'));
```

**Step 1: Move files and commit**

```bash
git add -A
git commit -m "chore: move fixture data files to tests/fixtures/"
```

---

## Task 15: Cleanup -- Remove Cypress Artifacts

**Files:**

- Delete: `cypress/` directory (entire tree)
- Delete: `cypress.config.ts`
- Verify: no remaining Cypress imports or references

**Step 1: Remove old Cypress directory and config**

```bash
rm -rf cypress/
rm cypress.config.ts
```

**Step 2: Search for any remaining Cypress references**

```bash
grep -r "cypress" --include="*.ts" --include="*.json" --include="*.yml" .
```

Fix any remaining references (import paths, config references, etc.)

**Step 3: Run full type-check and lint**

```bash
npm run type-check
npm run lint
```

Expected: No errors.

**Step 4: Run the full Playwright test suite**

```bash
npx playwright test --project=chromium
```

Expected: All 36 test files pass.

**Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove Cypress directory and config, migration complete"
```

---

## Task 16: Update Documentation

**Files:**

- Modify: `AGENTS.md`
- Modify: `SECURITY.md`
- Modify: `.env.example`
- Modify: `tests/FR-020/README.md`
- Modify: `tests/PD-042/README.md`

**Step 1: Update `AGENTS.md`**

Replace all Cypress references with Playwright equivalents:

- Commands section: replace `cypress run`, `cypress open` with `npx playwright test`, `npx playwright test --ui`
- Project structure section: update directory tree
- Code style guidelines: update import examples, selector patterns
- Test structure: replace `describe/it` examples with `test.describe/test`
- Custom commands section becomes fixtures pattern
- Page Object Model: update to Playwright-style POMs

**Step 2: Update `SECURITY.md`**

Replace `Cypress.env()` references with `process.env`. Update example patterns.

**Step 3: Update `.env.example`**

No variable changes needed -- same env vars work for Playwright.

**Step 4: Update READMEs**

Replace `cypress run --spec` commands with `npx playwright test` commands.

**Step 5: Commit**

```bash
git add -A
git commit -m "docs: update all documentation for Playwright migration"
```

---

## Execution Order and Dependencies

```
Task 1:  Initialize Playwright + deps     <- START HERE
  |
Task 2:  Auth setup (storageState)         <- depends on Task 1
  |
Task 3:  Migrate Page Objects              <- depends on Task 1
  |
  |-- Task 4:  Migrate FR-001 tests        <- depends on Tasks 2, 3
  |-- Task 5:  Migrate FR-020 tests (23)   <- depends on Tasks 2, 3
  |-- Task 6:  Migrate PD-042 tests (5)    <- depends on Tasks 2, 3
  +-- Task 7:  Migrate remaining tests (7) <- depends on Tasks 2, 3
       |
Task 8:  Migrate type definitions          <- independent, can run with Task 3
  |
Task 9:  Custom reporter + monitoring      <- depends on Task 8
  |
Task 10: Migrate error classifier          <- depends on Task 8
  |
Task 11: Migrate test reporter             <- depends on Tasks 8, 10
  |
Task 12: Migrate report scripts            <- depends on Tasks 10, 11
  |
Task 13: CI/CD workflow                    <- depends on Task 1
  |
Task 14: Move fixture data                 <- depends on Task 1
  |
Task 15: Cleanup Cypress                   <- depends on ALL above
  |
Task 16: Update docs                       <- depends on Task 15
```

Tasks 4-7 can be parallelized. Tasks 8-12 can be worked on in parallel with tests migration (Tasks 4-7).

---

## Risk Assessment

| Risk                                                     | Impact | Mitigation                                                                                                                                                                                                  |
| -------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Selector differences between Cypress and Playwright      | Medium | Both use CSS selectors. `cy.contains()` to `page.getByText/getByRole` may need tuning. Run each file after migration.                                                                                       |
| `cy.wait(ms)` timing differences                         | Medium | Playwright's auto-wait may make explicit waits unnecessary. Remove `waitForTimeout` calls that are not needed.                                                                                              |
| Session caching behavior differs                         | Low    | Playwright's `storageState` is more deterministic than `cy.session()`. Should be more reliable.                                                                                                             |
| Custom reporter data fidelity                            | Medium | Console logs and network requests now require explicit capture via fixture. Verify data appears in Sheets after migration.                                                                                  |
| Video format change (MP4 to WebM)                        | Low    | Playwright records in WebM format. Update any video processing logic. The HTML report and Drive upload should handle WebM.                                                                                  |
| Parallel execution risks on shared staging env           | Low    | Config set to `workers: 1` to match current sequential execution.                                                                                                                                           |
| `cypress/plugins/step-logger.ts` has no exact equivalent | Medium | Playwright's `test.step()` provides similar grouping. The custom reporter extracts step titles. Automatic command-level step logging (click X on Y) is lost -- tests must use explicit `test.step()` calls. |

---

## Estimated Effort

| Task                              | Estimated Time | Complexity       |
| --------------------------------- | -------------- | ---------------- |
| Task 1: Initialize Playwright     | 30 min         | Low              |
| Task 2: Auth setup                | 20 min         | Low              |
| Task 3: Migrate 4 Page Objects    | 1.5 hours      | Medium           |
| Task 4: FR-001 tests (13 tests)   | 45 min         | Medium           |
| Task 5: FR-020 tests (23 files)   | 2 hours        | Low (repetitive) |
| Task 6: PD-042 tests (5 files)    | 45 min         | Low              |
| Task 7: Remaining tests (7 files) | 1 hour         | Low              |
| Task 8: Type definitions          | 20 min         | Low              |
| Task 9: Custom reporter + fixture | 2 hours        | High             |
| Task 10: Error classifier         | 15 min         | Low              |
| Task 11: Test reporter adapter    | 1.5 hours      | High             |
| Task 12: Report scripts           | 1 hour         | Medium           |
| Task 13: CI/CD workflow           | 30 min         | Low              |
| Task 14: Move fixtures            | 10 min         | Low              |
| Task 15: Cleanup                  | 30 min         | Low              |
| Task 16: Update docs              | 1 hour         | Low              |
| **Total**                         | **~13 hours**  |                  |

---

## Verification Checklist

After full migration, verify:

- [ ] `npx playwright test --project=chromium` -- all 36 test files pass
- [ ] `npx playwright test --project=firefox` -- all tests pass on Firefox
- [ ] `npx playwright test --project=edge` -- all tests pass on Edge
- [ ] `npm run type-check` -- no TypeScript errors
- [ ] `npm run lint` -- no linting errors
- [ ] `npm run sheets:generate` -- report JSON generated from Playwright output
- [ ] `npm run report:html` -- HTML report generates successfully
- [ ] Context JSON files appear in `test-results/contexts/`
- [ ] Screenshots captured on failure
- [ ] Videos captured for all tests
- [ ] Traces captured on failure
- [ ] CI/CD workflow runs successfully on push
- [ ] Google Sheets receives test data (manual verify after CI run)
- [ ] No `cypress` references remain in codebase (`grep -r cypress . --include='*.ts'`)
