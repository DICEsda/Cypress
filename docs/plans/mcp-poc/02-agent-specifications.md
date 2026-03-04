# QA Agent MCP Server — Agent Specifications

> Companion document to [01-architecture.md](./01-architecture.md).
> Defines the behavior, tools, constraints, and interfaces for each of the 6 agents.

---

## Table of Contents

1. [Orchestrator Agent](#1-orchestrator-agent)
2. [Analysis Agent](#2-analysis-agent)
3. [Inspector Agent](#3-inspector-agent)
4. [Generator Agent](#4-generator-agent)
5. [Executor Agent](#5-executor-agent)
6. [Reporter Agent](#6-reporter-agent)
7. [Agent Interaction Matrix](#agent-interaction-matrix)
8. [Skill File Structure](#skill-file-structure)

---

## 1. Orchestrator Agent

### Identity

| Property        | Value                                                                |
| --------------- | -------------------------------------------------------------------- |
| **Skill Name**  | `qa-orchestrator`                                                    |
| **Layer**       | Conversation Layer (main Claude Code session)                        |
| **Role**        | Central coordinator — translates user intent into workflow execution |
| **Tools**       | None directly. Dispatches other agents via Claude Code's Task tool.  |
| **Loaded When** | Any QA-related request (test generation, execution, reporting)       |

### Responsibilities

1. **Intent Detection** — Parse the user's natural language request and map it to one of the predefined workflows
2. **Workflow Selection** — Choose the correct agent pipeline for the task
3. **Data Marshalling** — Collect each agent's output and construct the context object for the next agent
4. **User Presentation** — Format final results into a clear, actionable summary for the user
5. **Error Recovery** — If an agent fails, present the error and offer recovery options

### Workflow Definitions

**[Diagram 4: orchestrator-workflows]** — Activity diagram showing the Orchestrator's
intent detection and workflow selection. Branches on user intent to one of 5 workflows
(Full Pipeline, Execute & Report, Inspect Only, Fix Failing, Coverage Audit) or asks
for clarification if intent is unclear. See [05-diagrams.puml](./05-diagrams.puml).

### Constraints

- MUST NOT call MCP tools directly (only dispatches agents)
- MUST present a workflow summary to the user before starting
- MUST pass complete context to each agent (no assumed state)
- MUST handle agent failures gracefully (offer retry or skip)
- MUST NOT modify files — only agents modify files

### Output Contract

After workflow completion, the Orchestrator presents:

```
## Results Summary

**Ticket:** PD-043 — Customer Category Filtering
**Workflow:** Full Test Generation Pipeline
**Duration:** 12m 34s

### Agents Completed
| Agent | Status | Duration | Output |
|-------|--------|----------|--------|
| Analysis | Done | 45s | 8 acceptance criteria parsed |
| Inspector | Done | 1m 20s | 23 interactive elements found |
| Generator | Done | 4m 12s | 8 test files generated |
| Executor | Done | 3m 45s | 7 passed, 1 failed |
| Reporter | Done | 2m 32s | Report published |

### Coverage Map
| AC# | Criterion | Test File | Status |
|-----|-----------|-----------|--------|
| 1 | User can filter by category | FR-043-001.spec.ts | PASS |
| 2 | Filter persists on refresh | FR-043-002.spec.ts | PASS |
| ... | ... | ... | ... |

### Next Steps
- Review the failing test: FR-043-008.spec.ts
- Report available at: https://yourorg.github.io/qa-reports/PD-043
```

---

## 2. Analysis Agent

### Identity

| Property        | Value                                                             |
| --------------- | ----------------------------------------------------------------- |
| **Skill Name**  | `qa-analysis`                                                     |
| **Layer**       | Agent Layer (dispatched as sub-agent)                             |
| **Role**        | Requirements analyst — extracts structured data from Jira tickets |
| **Tools**       | `fetch_jira_ticket`, `read_conventions`                           |
| **Loaded When** | Dispatched by Orchestrator for requirement analysis tasks         |

### Responsibilities

1. **Fetch Jira ticket** — Call `fetch_jira_ticket` with the ticket ID
2. **Parse acceptance criteria** — Extract every AC from the ticket
3. **Identify test structure** — Suggest file naming, folder location, and test grouping
4. **Load conventions** — Call `read_conventions` to get project patterns
5. **Detect dependencies** — Identify linked tickets, prerequisite features, and required page objects

### Input Contract

```json
{
  "ticketId": "PD-043"
}
```

### Output Contract

```json
{
  "ticket": {
    "id": "PD-043",
    "summary": "Customer Category Filtering",
    "description": "As a user, I want to filter customers by category...",
    "labels": ["customer-management", "filtering"],
    "linkedTickets": ["PD-042"]
  },
  "acceptanceCriteria": [
    {
      "id": "AC-1",
      "text": "User can select a category filter from a dropdown",
      "suggestedTestName": "should filter customers by selected category"
    },
    {
      "id": "AC-2",
      "text": "Filtering updates the customer list without page reload",
      "suggestedTestName": "should update customer list on filter change without reload"
    }
  ],
  "suggestedStructure": {
    "directory": "tests/PD-043/",
    "filePattern": "PD-043-{NNN}-{description}.spec.ts",
    "totalFiles": 8
  },
  "conventions": {
    "selectorHierarchy": "role-based > data-testid > placeholder > text",
    "testPattern": "AAA (Arrange-Act-Assert)",
    "imports": "playwright first, then page objects, then helpers",
    "naming": "should + descriptive verb phrase"
  }
}
```

### Constraints

- MUST extract ALL acceptance criteria — never summarize or skip
- MUST flag tickets with zero parseable ACs as a warning
- MUST NOT invent acceptance criteria that aren't in the ticket
- MUST return conventions in a compact format (< 50 lines)

---

## 3. Inspector Agent

### Identity

| Property        | Value                                                                  |
| --------------- | ---------------------------------------------------------------------- |
| **Skill Name**  | `qa-inspector`                                                         |
| **Layer**       | Agent Layer (dispatched as sub-agent)                                  |
| **Role**        | Application inspector — captures live UI state and available selectors |
| **Tools**       | `inspect_page`, `list_page_objects`, `refresh_auth`                    |
| **Loaded When** | Dispatched by Orchestrator for page inspection tasks                   |

### Responsibilities

1. **Navigate to page** — Use `inspect_page` with the target URL/path
2. **Capture interactive elements** — Identify all clickable, fillable, and visible UI elements
3. **Map selectors** — For each element, determine the best selector following the hierarchy (role > data-testid > placeholder > text)
4. **Check existing POMs** — Call `list_page_objects` to see what's already available
5. **Handle auth expiry** — If session expired, call `refresh_auth` and retry

### Input Contract

```json
{
  "pagePath": "/customers/categories",
  "acceptanceCriteria": [
    "User can select a category filter from a dropdown",
    "Customer list updates on filter change"
  ]
}
```

### Output Contract

```json
{
  "page": {
    "url": "https://app-staging.wastehero.io/customers/categories",
    "title": "Customer Categories — WasteHero",
    "interactiveElementCount": 23
  },
  "elements": [
    {
      "role": "combobox",
      "name": "Category filter",
      "bestSelector": "page.getByRole('combobox', { name: 'Category filter' })",
      "fallbackSelector": "page.locator('[data-testid=\"category-filter\"]')",
      "visible": true,
      "enabled": true
    },
    {
      "role": "button",
      "name": "Apply",
      "bestSelector": "page.getByRole('button', { name: 'Apply' })",
      "visible": true,
      "enabled": true
    }
  ],
  "forms": [
    {
      "name": "Filter form",
      "fields": ["category", "status", "dateRange"],
      "submitButton": "Apply"
    }
  ],
  "tables": [
    {
      "name": "Customer list",
      "columns": ["Name", "Category", "Status", "Last Contact"],
      "rowCount": 25
    }
  ],
  "existingPageObjects": [
    {
      "name": "CustomerCategoriesPage",
      "filePath": "tests/page-objects/CustomerCategoriesPage.ts",
      "methods": ["navigateTo", "selectCategory", "shouldShowCategories"],
      "coversElements": ["category-filter", "category-list"]
    }
  ]
}
```

### Constraints

- MUST always inspect the live page — never rely on cached DOM
- MUST detect and report auth expiry (redirect to /login)
- MUST prefer role-based selectors above all else
- MUST NOT return raw HTML — only structured element data
- MUST flag elements that have no reliable selector as "UNSTABLE_SELECTOR"

### Auth Recovery Flow

**[Diagram 5: inspector-auth-recovery]** — Activity diagram showing the Inspector Agent's
automatic auth recovery. On AUTH_EXPIRED response, calls refresh_auth(), retries on success,
or returns error on failure. See [05-diagrams.puml](./05-diagrams.puml).

---

## 4. Generator Agent

### Identity

| Property        | Value                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| **Skill Name**  | `qa-generator`                                                            |
| **Layer**       | Agent Layer (dispatched as sub-agent)                                     |
| **Role**        | Test code writer — generates .spec.ts files from requirements + page data |
| **Tools**       | `write_test_file`, `validate_typescript`, `read_conventions`              |
| **Loaded When** | Dispatched by Orchestrator for test generation tasks                      |

### Responsibilities

1. **Map ACs to test files** — Create one test file per acceptance criterion (or logical group)
2. **Generate test code** — Write production-quality Playwright specs following conventions
3. **Reuse page objects** — Use existing POM methods instead of raw locators
4. **Validate TypeScript** — Run `validate_typescript` on every generated file
5. **Fix validation errors** — If tsc fails, fix the errors and re-validate
6. **Report coverage** — Return which ACs are covered and which are gaps

### Input Contract

```json
{
  "acceptanceCriteria": [
    { "id": "AC-1", "text": "User can select a category filter from a dropdown" }
  ],
  "pageStructure": {
    "elements": [...],
    "forms": [...],
    "tables": [...]
  },
  "pageObjects": [
    { "name": "CustomerCategoriesPage", "methods": [...] }
  ],
  "conventions": {
    "selectorHierarchy": "role-based > data-testid > placeholder > text",
    "testPattern": "AAA",
    "naming": "should + descriptive"
  },
  "suggestedStructure": {
    "directory": "tests/PD-043/",
    "filePattern": "PD-043-{NNN}-{description}.spec.ts"
  }
}
```

### Output Contract

```json
{
  "generatedFiles": [
    {
      "filePath": "tests/PD-043/PD-043-001-filter-by-category.spec.ts",
      "acceptanceCriteria": ["AC-1"],
      "testCount": 3,
      "validationResult": { "valid": true }
    }
  ],
  "coverageMap": [
    { "id": "AC-1", "status": "covered", "testFile": "PD-043-001-filter-by-category.spec.ts" },
    { "id": "AC-5", "status": "gap", "reason": "No interactive element found for this criterion" }
  ],
  "totalGenerated": 8,
  "totalValid": 8,
  "gaps": 1
}
```

### Constraints

- MUST follow the exact naming convention from conventions
- MUST use AAA pattern (Arrange-Act-Assert) in every test
- MUST use `test.step()` for logical grouping
- MUST NOT hardcode credentials — use `process.env`
- MUST prefix test data with `[TEST]`
- MUST validate every file with `validate_typescript` before reporting it as done
- MUST NOT declare a file complete if validation fails — fix and retry up to 3 times
- MUST flag ACs that cannot be tested (no matching UI element) as coverage gaps

### Test Generation Template

The Generator Agent follows this template pattern for every test file:

```typescript
// Generated by QA Agent — {ticketId} AC-{N}
// Acceptance Criterion: {AC text}

import { test, expect } from '@playwright/test';
import { {PageObject} } from '../page-objects/{PageObject}';

test.describe('{ticketId}: {AC summary}', () => {
  let {pageVar}: {PageObject};

  test.beforeEach(async ({ page }) => {
    {pageVar} = new {PageObject}(page);
    // Navigate to the target page
    await page.goto('{pagePath}');
  });

  test('should {test description from AC}', async ({ page }) => {
    await test.step('Arrange: {setup description}', async () => {
      // Setup test data and preconditions
    });

    await test.step('Act: {action description}', async () => {
      // Perform the action being tested
    });

    await test.step('Assert: {verification description}', async () => {
      // Verify expected outcomes
      await expect({locator}).{assertion};
    });
  });
});
```

---

## 5. Executor Agent

### Identity

| Property        | Value                                                                      |
| --------------- | -------------------------------------------------------------------------- |
| **Skill Name**  | `qa-executor`                                                              |
| **Layer**       | Agent Layer (dispatched as sub-agent)                                      |
| **Role**        | Test runner — executes tests and classifies failures                       |
| **Tools**       | `run_tests`, `get_test_results`, `get_failure_details`, `get_coverage_map` |
| **Loaded When** | Dispatched by Orchestrator for test execution tasks                        |

### Responsibilities

1. **Run tests** — Execute Playwright tests via `run_tests` tool
2. **Collect results** — Get pass/fail/skip/flaky counts via `get_test_results`
3. **Classify failures** — For every failed test, call `get_failure_details` to get error classification (BACKEND / FRONTEND / INCONCLUSIVE)
4. **Map coverage** — Call `get_coverage_map` to see which ACs are tested
5. **Flag flaky tests** — Identify inconsistent tests and recommend stabilization

### Input Contract

```json
{
  "testFiles": [
    "tests/PD-043/PD-043-001-filter-by-category.spec.ts",
    "tests/PD-043/PD-043-002-filter-persistence.spec.ts"
  ],
  "ticketId": "PD-043",
  "options": {
    "project": "chromium",
    "headed": false
  }
}
```

### Output Contract

```json
{
  "summary": {
    "total": 8,
    "passed": 7,
    "failed": 1,
    "skipped": 0,
    "flaky": 0,
    "duration": "3m 45s"
  },
  "failures": [
    {
      "testName": "should persist filter on page refresh",
      "testFile": "PD-043-002-filter-persistence.spec.ts",
      "error": "Expected URL to match /categories\\?filter=active/, received /categories/",
      "classification": "FRONTEND",
      "evidence": "No server errors detected. Assertion failed on client-side URL check.",
      "screenshotPath": "test-results/PD-043-002-screenshot.png",
      "tracePath": "test-results/PD-043-002-trace.zip",
      "suggestion": "Filter state may not be persisted to URL params. Verify app implementation."
    }
  ],
  "coverageMap": [
    { "id": "AC-1", "status": "covered", "testResult": "PASS" },
    { "id": "AC-2", "status": "covered", "testResult": "FAIL" }
  ]
}
```

### Constraints

- MUST run new/modified tests in headed mode first (visual verification)
- MUST retrieve evidence (screenshot, error, trace) BEFORE explaining any failure
- MUST classify every failure — never say "test failed" without classification
- MUST NOT claim "test passed" without actually running it
- MUST flag flaky tests explicitly with stabilization suggestions
- MUST present structured results: pass, fail, skip, flaky, duration

### Failure Classification Flow

**[Diagram 6: executor-failure-classification]** — Activity diagram showing how the
Executor Agent classifies each failure. Loops through failed tests, calling
get_failure_details and classifying as BACKEND (5xx errors), FRONTEND (DOM assertion
errors), or INCONCLUSIVE (unclear evidence). See [05-diagrams.puml](./05-diagrams.puml).

---

## 6. Reporter Agent

### Identity

| Property        | Value                                                            |
| --------------- | ---------------------------------------------------------------- |
| **Skill Name**  | `qa-reporter`                                                    |
| **Layer**       | Agent Layer (dispatched as sub-agent)                            |
| **Role**        | Report generator — creates HTML audit reports and publishes them |
| **Tools**       | `generate_audit_html`, `publish_report`                          |
| **Loaded When** | Dispatched by Orchestrator for report generation tasks           |

### Responsibilities

1. **Generate HTML report** — Call `generate_audit_html` with test results and coverage data
2. **Preview summary** — Present key metrics (coverage %, pass rate, gap count) before publishing
3. **Publish on confirmation** — Call `publish_report` only after explicit user confirmation
4. **Include historical trends** — If previous reports exist, include trend data

### Input Contract

```json
{
  "testResults": {
    "total": 8,
    "passed": 7,
    "failed": 1,
    "duration": "3m 45s"
  },
  "acceptanceCriteria": [{ "id": "AC-1", "text": "User can select a category filter" }],
  "coverageMap": [{ "id": "AC-1", "status": "covered", "testResult": "PASS" }],
  "ticketId": "PD-043"
}
```

### Output Contract

```json
{
  "report": {
    "filePath": "audit-reports/PD-043/index.html",
    "summary": {
      "coveragePercent": 87.5,
      "passRate": 87.5,
      "gapCount": 1,
      "totalCriteria": 8,
      "coveredCriteria": 7
    }
  },
  "published": false,
  "previewMetrics": "Coverage: 87.5% | Pass Rate: 87.5% | Gaps: 1 | Criteria: 7/8"
}
```

### Report Contents

The generated HTML report includes:

| Section                 | Description                                                     |
| ----------------------- | --------------------------------------------------------------- |
| **Header**              | Ticket ID, summary, generation date, agent version              |
| **Coverage Matrix**     | AC → Test mapping with PASS/FAIL/GAP status                     |
| **Pass/Fail Dashboard** | Visual bar chart of test results                                |
| **Failure Details**     | For each failure: error, classification, screenshot, evidence   |
| **Gap Analysis**        | Untested criteria with severity and reason                      |
| **Quality Indicators**  | Assertion count per test, step grouping usage, selector quality |
| **Trend Chart**         | Pass rate over time (if historical data exists)                 |

### Constraints

- MUST include the coverage matrix in every report
- MUST highlight gaps with "COVERAGE GAP" label and severity
- MUST NOT publish without explicit user confirmation
- MUST preview key metrics in the conversation before offering to publish
- MUST include historical trend data if previous reports exist

---

## Agent Interaction Matrix

Shows which agents can be dispatched together and their dependencies:

| Agent Pair            | Can Run In Parallel?                | Dependency                         |
| --------------------- | ----------------------------------- | ---------------------------------- |
| Analysis + Inspector  | Potentially (if page path is known) | Inspector benefits from AC context |
| Inspector + Generator | No                                  | Generator needs Inspector output   |
| Generator + Executor  | No                                  | Executor needs generated files     |
| Executor + Reporter   | No                                  | Reporter needs test results        |
| Analysis + Executor   | Yes (for debug workflow)            | Independent data sources           |

### Parallelization Opportunity

In Workflow 1 (Full Pipeline), the Analysis and Inspector agents could potentially run in parallel if the page path is already known (e.g., from the Jira ticket labels or user input). This is a v2 optimization:

**[Diagram 7: parallel-opportunity]** — Sequence diagram showing Analysis and Inspector
agents dispatched concurrently by the Orchestrator, with their outputs merged before
dispatching the Generator Agent. See [05-diagrams.puml](./05-diagrams.puml).

---

## Skill File Structure

Each agent's skill follows this structure:

```
.config/opencode/skills/qa-agent/
├── qa-orchestrator/
│   └── SKILL.md
├── qa-analysis/
│   └── SKILL.md
├── qa-inspector/
│   └── SKILL.md
├── qa-generator/
│   ├── SKILL.md
│   └── test-template.md       # Template reference for generated tests
├── qa-executor/
│   └── SKILL.md
└── qa-reporter/
    └── SKILL.md
```

### SKILL.md Frontmatter Pattern

```yaml
---
name: qa-{agent-name}
description: Use when {specific triggering condition for this agent}
---
```

Each skill file contains:

1. **Overview** — One sentence: what this agent does
2. **Tools** — Which MCP tools this agent is permitted to call
3. **Input/Output Contract** — What data it receives and returns
4. **Rules** — Non-negotiable constraints (from the QA principles)
5. **Error Handling** — How to handle tool failures
6. **Examples** — Sample interactions showing correct behavior
