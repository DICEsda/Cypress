# Security & Safety Guide for Playwright Testing

This guide covers how to keep your credentials safe and avoid damaging the application under test.

---

## 🔐 Part 1: Keeping Credentials Safe

### ❌ **NEVER Do This**

```typescript
// ❌ DANGER - Hardcoded credentials
test('should login', async ({ page }) => {
  await page.goto('/login');
  await page.locator('[data-testid="email"]').fill('myemail@example.com'); // ❌ Exposed!
  await page.locator('[data-testid="password"]').fill('MyPassword123!'); // ❌ Exposed!
  await page.locator('[data-testid="login-btn"]').click();
});
```

**Why this is dangerous:**

- ✅ Credentials visible in code
- ✅ Visible in version control (Git)
- ✅ Visible in CI/CD logs
- ✅ Anyone with repo access can see them

---

## ✅ Solution 1: Environment Variables (.env File)

### **Step 1: Create `.env` file** (Local Development)

```bash
# .env - NEVER commit this file!
TEST_USER_EMAIL=test.user@example.com
TEST_USER_PASSWORD=SecurePassword123!
TEST_ADMIN_EMAIL=admin@example.com
TEST_ADMIN_PASSWORD=AdminPass456!
BASE_URL=https://staging.yourfinanceapp.com
```

### **Step 2: Update `.gitignore`**

```
# Environment files - NEVER commit these!
.env
.env.local
.env.*.local
*.env

# Playwright auth state
.auth/
```

### **Step 3: Create `.env.example`** (Template for Team)

```bash
# .env.example - Safe to commit (no real values)
TEST_USER_EMAIL=your-test-email@example.com
TEST_USER_PASSWORD=your-test-password
TEST_ADMIN_EMAIL=admin-email@example.com
TEST_ADMIN_PASSWORD=admin-password
BASE_URL=https://staging.yourfinanceapp.com
```

### **Step 4: Load Environment Variables**

Install dotenv:

```bash
npm install --save-dev dotenv
```

Update `playwright.config.ts`:

```typescript
import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

export default defineConfig({
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
  },
});
```

Environment variables are accessed directly via `process.env` in Playwright tests — no special config bridge is needed.

### **Step 5: Use in Tests (Secure Way)**

```typescript
// ✅ SAFE - Using environment variables
test.describe('Login Test', () => {
  test('should login securely', async ({ page }) => {
    await page.goto('/login');

    // Get credentials from environment variables
    await page.locator('[data-testid="email"]').fill(process.env.TEST_USER_EMAIL!);
    await page.locator('[data-testid="password"]').fill(process.env.TEST_USER_PASSWORD!);
    await page.locator('[data-testid="login-btn"]').click();

    // Verify login
    await expect(page).toHaveURL(/dashboard/);
  });
});
```

---

## ✅ Solution 2: CI/CD Secrets (GitHub Actions, GitLab CI)

### **For GitHub Actions**

1. Go to **Repository Settings** → **Secrets and variables** → **Actions**
2. Add secrets:
   - `TEST_USER_EMAIL`
   - `TEST_USER_PASSWORD`
   - `TEST_ADMIN_EMAIL`
   - `TEST_ADMIN_PASSWORD`

3. Use in workflow:

```yaml
# .github/workflows/playwright.yml
name: Playwright Tests

on: [push, pull_request]

jobs:
  playwright-run:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps

      - name: Run Playwright Tests
        env:
          # Pass secrets to Playwright
          TEST_USER_EMAIL: ${{ secrets.TEST_USER_EMAIL }}
          TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}
          TEST_ADMIN_EMAIL: ${{ secrets.TEST_ADMIN_EMAIL }}
          TEST_ADMIN_PASSWORD: ${{ secrets.TEST_ADMIN_PASSWORD }}
        run: npx playwright test
```

---

## 🛡️ Best Practices for Credentials

### 1. **Use Test-Specific Accounts**

```
❌ DON'T use your real personal account
✅ DO create dedicated test accounts:
   - test.user@yourcompany.com
   - test.admin@yourcompany.com
```

### 2. **Use Different Credentials Per Environment**

```typescript
// playwright.config.ts
const environments = {
  staging: {
    baseURL: 'https://staging.yourapp.com',
    userEmail: process.env.STAGING_USER_EMAIL,
  },
  production: {
    baseURL: 'https://yourapp.com',
    userEmail: process.env.PROD_USER_EMAIL, // ❌ Better not to test on prod!
  },
};
```

### 3. **Rotate Test Credentials Regularly**

- Change test passwords every 90 days
- Use password managers (1Password, LastPass) for team sharing
- Never share credentials via email or Slack

### 4. **Use `storageState` for Authentication Caching**

```typescript
// tests/auth.setup.ts
import { test as setup, expect } from '@playwright/test';

setup('authenticate', async ({ page }) => {
  await page.goto('/login');
  await page.locator('[data-testid="email"]').fill(process.env.TEST_USER_EMAIL!);
  await page.locator('[data-testid="password"]').fill(process.env.TEST_USER_PASSWORD!);
  await page.locator('[data-testid="login-btn"]').click();
  await expect(page).toHaveURL(/dashboard/);

  // Save signed-in state to reuse across tests
  await page.context().storageState({ path: '.auth/user.json' });
});
```

```typescript
// playwright.config.ts - reference the setup project and storageState
export default defineConfig({
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { storageState: '.auth/user.json' },
      dependencies: ['setup'],
    },
  ],
});
```

```typescript
// Use in tests - authentication is automatic via storageState
test.describe('Dashboard Test', () => {
  test('should display dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    // Test continues... user is already authenticated
  });
});
```

---

## 🛠️ Part 2: Not Messing Up the Webpage

### ❌ **Rule #1: NEVER Test on Production**

```typescript
// ❌ DANGER - Testing on production
export default defineConfig({
  use: {
    baseURL: 'https://yourapp.com', // ❌ Real users affected!
  },
});
```

**Why this is dangerous:**

- Creates real transactions
- Deletes real data
- Affects real users
- Can trigger payment processing
- May violate compliance regulations

---

## ✅ **Rule #2: Always Use Staging/Test Environment**

```typescript
// ✅ SAFE - Testing on staging
export default defineConfig({
  use: {
    baseURL: 'https://staging.yourapp.com', // ✅ Safe sandbox
  },
});
```

### **Ideal Environment Setup:**

```
1. Local Development → http://localhost:3000
2. Staging/QA        → https://staging.yourapp.com
3. Production        → https://yourapp.com (NO TESTING!)
```

---

## ✅ **Rule #3: Use Test Data That Can Be Safely Deleted**

### **Example: Namespaced Test Data**

```typescript
// ✅ GOOD - Clearly marked test data
test.describe('Add Transaction', () => {
  test('should add expense', async ({ page }) => {
    const testTransaction = {
      amount: 50.0,
      category: 'Groceries',
      description: '[TEST] Weekly groceries - AUTO GENERATED',
      date: '2026-02-12',
    };

    await page.locator('[data-testid="add-transaction"]').click();
    await page.locator('[data-testid="amount"]').fill(testTransaction.amount.toString());
    await page.locator('[data-testid="description"]').fill(testTransaction.description);
    // ... continue test
  });
});
```

**Benefits:**

- Easy to identify test data: Search for `[TEST]`
- Can be bulk-deleted after test runs
- Won't confuse real data

---

## ✅ **Rule #4: Database Seeding & Cleanup**

### **Before Each Test Suite (Seed Data)**

```typescript
// tests/fixtures/seed.ts or use globalSetup in playwright.config.ts
import { test } from '@playwright/test';

test.beforeAll(async ({ request }) => {
  // Seed test database with known state via API
  await request.post('/api/test/seed', {
    data: {
      users: [
        { email: 'test@example.com', role: 'user' },
        { email: 'admin@example.com', role: 'admin' },
      ],
      transactions: [],
      budgets: [],
    },
  });
});
```

### **After Each Test Suite (Cleanup)**

```typescript
test.afterAll(async ({ request }) => {
  // Clean up test data via API
  await request.delete('/api/test/cleanup', {
    data: {
      deleteUsersWithPrefix: '[TEST]',
      deleteTransactionsWithPrefix: '[TEST]',
    },
  });
});
```

### **Implementing Cleanup with Global Setup/Teardown**

```typescript
// global-teardown.ts
import { request } from '@playwright/test';

async function globalTeardown() {
  const context = await request.newContext({
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
  });

  await context.delete('/api/test/cleanup');
  await context.dispose();
}

export default globalTeardown;
```

```typescript
// playwright.config.ts
export default defineConfig({
  globalTeardown: './global-teardown.ts',
});
```

---

## ✅ **Rule #5: Use API Mocking for Read-Only Pages**

### **Intercept and Mock Responses with `page.route()`**

```typescript
test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Mock API responses - no real data created
    await page.route('**/api/transactions', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ id: 1, amount: 50, description: 'Mock transaction' }]),
      })
    );

    await page.route('**/api/budgets', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ id: 1, name: 'Mock budget', limit: 500 }]),
      })
    );

    await page.goto('/dashboard');
  });

  test('should display dashboard', async ({ page }) => {
    await expect(page.locator('[data-testid="transactions-list"]')).toBeVisible();
    // Test UI without affecting database
  });
});
```

**Benefits:**

- ✅ No database writes
- ✅ Faster tests
- ✅ Predictable data
- ✅ Safe for any environment

---

## ✅ **Rule #6: Implement Test Isolation**

### **Each Test Should Be Independent**

```typescript
// ✅ GOOD - Test creates its own data
test.describe('Edit Transaction', () => {
  let transactionId: string;

  test.beforeEach(async ({ request }) => {
    // Create test transaction via API
    const response = await request.post('/api/transactions', {
      data: {
        amount: 100,
        description: '[TEST] Transaction for editing',
      },
    });
    const body = await response.json();
    transactionId = body.id;
  });

  test('should edit transaction', async ({ page }) => {
    await page.goto(`/transactions/${transactionId}/edit`);
    await page.locator('[data-testid="amount"]').clear();
    await page.locator('[data-testid="amount"]').fill('150');
    await page.locator('[data-testid="save"]').click();

    // Verify change
    await expect(page.locator('[data-testid="amount"]')).toContainText('150');
  });

  test.afterEach(async ({ request }) => {
    // Clean up test transaction
    await request.delete(`/api/transactions/${transactionId}`);
  });
});
```

---

## 🎯 Complete Security Checklist

### **Before Running Tests:**

- [ ] ✅ Using `.env` file for credentials
- [ ] ✅ `.env` is in `.gitignore`
- [ ] ✅ `.env.example` exists for team reference
- [ ] ✅ `baseUrl` points to staging/test environment
- [ ] ✅ Test accounts created (not personal accounts)
- [ ] ✅ Database seeding/cleanup scripts ready
- [ ] ✅ CI/CD secrets configured (GitHub Actions, etc.)

### **During Development:**

- [ ] ✅ Never commit credentials to Git
- [ ] ✅ Test data prefixed with `[TEST]` or similar
- [ ] ✅ Tests are isolated (create/cleanup own data)
- [ ] ✅ Using `storageState` for auth caching

### **Before Pushing to Repository:**

```bash
# Check for accidentally committed secrets
git diff HEAD

# Verify .env is not staged
git status | grep -i "\.env"

# If you accidentally committed secrets:
git reset HEAD~1  # Undo last commit (if not pushed)
# Then re-commit without secrets
```

---

## 🚨 Emergency: "I Accidentally Committed Credentials!"

### **If Credentials Are in Git History:**

1. **Immediately rotate credentials** (change passwords)
2. **Remove from Git history:**

   ```bash
   # Remove file from Git history
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all

   # Force push (if already pushed)
   git push origin --force --all
   ```

3. **Notify your team**
4. **Review repository access logs**

---

## 📚 Additional Resources

- **Playwright Configuration**: https://playwright.dev/docs/test-configuration
- **GitHub Secrets**: https://docs.github.com/en/actions/security-guides/encrypted-secrets
- **Security Best Practices**: https://owasp.org/www-project-top-ten/

---

## 🎯 Quick Reference: Safe Test Pattern

```typescript
// tests/FR-020/FR-020-add-transaction.spec.ts
import { test, expect } from '@playwright/test';
import { TransactionsPage } from '../page-objects/TransactionsPage';

test.describe('FR-020: Add Transaction @critical @transactions', () => {
  let transactionsPage: TransactionsPage;

  test.beforeEach(async ({ page }) => {
    transactionsPage = new TransactionsPage(page);
    await transactionsPage.visit();
  });

  test('should add expense transaction', async ({ page }) => {
    // Arrange - Use test data
    const testTransaction = {
      amount: 50,
      category: 'Groceries',
      description: `[TEST] Weekly groceries ${Date.now()}`,
    };

    // Act - Perform test action
    await transactionsPage.addTransaction(testTransaction);

    // Assert - Verify result
    await transactionsPage.shouldShowSuccessMessage();
    await transactionsPage.shouldDisplayTransaction(testTransaction);
  });

  test.afterEach(async ({ request }) => {
    // Cleanup - Remove test data via API
    await request.delete('/api/test/cleanup-transactions');
  });
});
```

---

## Summary

### **For Credentials:**

✅ Use `.env` files (gitignored)
✅ Use `process.env` in tests
✅ Use CI/CD secrets for automation
✅ Never hardcode credentials

### **For Safety:**

✅ Never test on production
✅ Always use staging/test environment
✅ Prefix test data with `[TEST]`
✅ Implement cleanup after tests
✅ Use test-specific accounts

**Remember: Security and safety are not optional - they're essential!**
