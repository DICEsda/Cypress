# QA Agent MCP Server — Design & Proposal

**Date:** February 27, 2026
**Author:** QA Engineering Team
**Status:** Design Complete — Pending Approval
**Version:** 1.0

---

## Executive Summary

We propose building a **QA Agent** — an AI-powered testing assistant that integrates
directly into our development workflow through Claude AI. The agent automates the most
time-consuming parts of our QA process: writing end-to-end tests from Jira requirements,
executing them against staging, and producing audit reports for team review.

The agent is delivered as a self-contained package that any team member can install in
under 5 minutes. It connects to our existing tools (Jira Cloud, Playwright, GitHub) with
zero additional infrastructure cost.

**What it does:**

- Reads a Jira ticket and extracts every acceptance criterion
- Inspects the live staging app to understand the actual UI (selectors, forms, tables)
- Generates production-quality Playwright test specs that follow our exact coding conventions
- Runs the generated tests and classifies any failures
- Produces HTML audit reports showing test coverage mapped to acceptance criteria
- Publishes reports to GitHub Pages for team-wide visibility

**Why it matters:**

- **Speed:** Generating a full test suite for a feature ticket currently takes 2-4 hours
  of manual work. The agent reduces this to ~15 minutes of guided interaction.
- **Coverage consistency:** The agent enforces that every acceptance criterion has a
  corresponding test. No criteria get missed due to human oversight.
- **Team visibility:** Stakeholders can browse audit reports without needing QA tooling
  installed, seeing exactly what's tested and what isn't.
- **Convention adherence:** Every generated test follows our established patterns —
  naming conventions, page object usage, selector hierarchy, assertion style. No drift.

**Cost:** $0 additional. Uses our existing Claude subscription, free GitHub Pages hosting,
and free-tier GitHub Actions for CI.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Proposed Solution](#proposed-solution)
3. [Architecture](#architecture)
4. [MCP Tools Specification](#mcp-tools-specification)
5. [Skills — Hardcoded QA Principles](#skills--hardcoded-qa-principles)
6. [Token Optimization](#token-optimization)
7. [Reliability & Security](#reliability--security)
8. [Package Structure & Installation](#package-structure--installation)
9. [Environment & Resources](#environment--resources)
10. [Future Expansion](#future-expansion)
11. [Open Questions](#open-questions)
12. [Risk Assessment](#risk-assessment)
13. [Timeline Estimate](#timeline-estimate)

---

## Problem Statement

Our QA process for the WasteHero staging application involves writing Playwright E2E tests
that map to functional requirements defined in Jira Cloud tickets. The current pain points:

1. **Manual test creation is slow.** Each feature ticket (e.g., PD-042 with 30 test cases)
   requires hours of manual spec writing, even with page objects and helpers in place.

2. **Coverage gaps go unnoticed.** There is no automated way to verify that every acceptance
   criterion in a Jira ticket has a corresponding test. Gaps are discovered late, during
   review or — worse — after deployment.

3. **Convention drift.** As the team grows, test quality and style diverge. Selectors,
   assertion patterns, file naming, and import organization vary between authors.

4. **Limited team visibility.** Test results live in CI logs and local HTML reports.
   Stakeholders (product managers, tech leads) have no easy way to audit test coverage
   or quality without QA tooling knowledge.

---

## Proposed Solution

Build a **QA Agent MCP Server** — a TypeScript service that exposes testing capabilities
as tools that Claude AI can call. The agent operates through the Model Context Protocol
(MCP), meaning it integrates natively with Claude Code and Claude Desktop without requiring
a separate UI, API keys, or additional AI service costs.

### How It Works

A team member opens Claude Code and types a natural language request:

> "Generate tests for Jira ticket PD-043"

Claude, guided by hardcoded QA skills (best practices baked into the agent), calls
the appropriate MCP tools:

1. **Fetches the Jira ticket** — extracts acceptance criteria, summary, labels
2. **Inspects the staging app** — navigates to the relevant page, captures the DOM
   structure, identifies interactive elements and their selectors
3. **Reads project conventions** — loads our AGENTS.md, page object inventory, and
   naming patterns
4. **Generates test files** — writes `.spec.ts` files following our exact conventions,
   one test per acceptance criterion
5. **Validates TypeScript** — runs `tsc --noEmit` to catch type errors before the
   human ever sees the code
6. **Presents a coverage map** — shows which acceptance criteria are now covered and
   flags any gaps

The team member reviews the generated tests, asks Claude to adjust if needed, then
runs them:

> "Run the tests I just generated"

Claude calls execution tools, reports results, and classifies any failures. Finally:

> "Generate an audit report and publish it"

Claude produces an HTML report and publishes it to GitHub Pages, where any team member
can browse coverage matrices, pass/fail dashboards, and quality metrics.

### Key Design Decisions

| Decision      | Choice                    | Rationale                                                                                                                                                                                                |
| ------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI Framework  | None (no LangChain)       | Claude's native tool-calling via MCP handles orchestration. LangChain adds abstraction overhead without proportional benefit for this use case. Can migrate to LangGraph later if complexity demands it. |
| Interface     | MCP server + HTML reports | Interactive work via Claude conversation, async team review via static HTML. No custom UI to build or maintain.                                                                                          |
| Language      | TypeScript                | Matches existing test suite stack. Single language for the entire QA ecosystem.                                                                                                                          |
| Hosting       | GitHub Pages (free)       | Audit reports as static HTML. No server costs, no infrastructure to maintain.                                                                                                                            |
| QA principles | Hardcoded skills          | Non-negotiable. The agent follows established QA rules unconditionally, ensuring consistency regardless of who uses it.                                                                                  |
| Packaging     | Superpowers-style repo    | Self-installing via Claude. README contains setup prompt. No npm publish needed.                                                                                                                         |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  Claude Code / Claude Desktop                        │
│  User interacts conversationally.                    │
│  QA skills loaded automatically — guide Claude's     │
│  behavior, enforce conventions, ensure coverage.     │
└──────────────┬──────────────────────────────────────┘
               │ MCP Protocol (stdio)
┌──────────────▼──────────────────────────────────────────────────┐
│  qa-agent MCP Server (TypeScript / Node.js)                      │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Composite Tool                                          │    │
│  │  prepare_generation_context                              │    │
│  │  (bundles ticket + page + page objects + conventions     │    │
│  │   into a single token-optimized response)                │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Generation Tools          Execution Tools                       │
│  ┌──────────────────┐     ┌────────────────────┐                │
│  │ fetch_jira_ticket │     │ run_tests          │                │
│  │ inspect_page      │     │ get_test_results   │                │
│  │ list_page_objects │     │ get_failure_details │                │
│  │ read_conventions  │     │ get_coverage_map   │                │
│  │ write_test_file   │     └────────────────────┘                │
│  │ validate_typescript│                                          │
│  └──────────────────┘     Reporting Tools      Auth Tools        │
│                           ┌────────────────┐  ┌──────────────┐  │
│                           │generate_audit_ │  │refresh_auth  │  │
│                           │html            │  │              │  │
│                           │publish_report  │  │              │  │
│                           └────────────────┘  └──────────────┘  │
│                                                                  │
│  Cross-Cutting: Token optimization, caching, error handling,     │
│  path validation, input sanitization, rate limiting              │
└───────────────┬──────────────────────┬───────────────────────────┘
                │                      │
         Playwright → staging    Writes HTML to
         Jira Cloud API          audit-reports/
                                       │
                                       ▼
                              ┌─────────────────┐
                              │  GitHub Pages    │
                              │  (free, auto-    │
                              │  deployed)       │
                              │                  │
                              │  Team browses:   │
                              │  yourorg.github  │
                              │  .io/qa-reports  │
                              └─────────────────┘
```

**Key principle:** The MCP server is a tool provider, not an orchestrator. Claude is the
reasoning engine — it decides tool order, handles retries on validation failure, and adapts
its approach. The server provides data and capabilities; Claude provides intelligence.

---

## MCP Tools Specification

### Composite Tool

#### `prepare_generation_context`

The primary entry point for test generation. Combines 4 separate tool calls into one
token-optimized response, reducing token usage by ~65-75%.

| Property         | Detail                                                                  |
| ---------------- | ----------------------------------------------------------------------- |
| Input            | `ticketId` (string), `pagePath` (string)                                |
| Internally calls | fetch_jira_ticket + inspect_page + list_page_objects + read_conventions |
| Returns          | Single compressed JSON: `{ ticket, page, pageObjects, conventions }`    |

### Generation Tools

#### `fetch_jira_ticket`

| Property     | Detail                                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Input        | `ticketId` (string, e.g. "PD-043"), optional `refresh` (boolean)                                            |
| What it does | Calls Jira Cloud REST API v3, extracts summary, description, acceptance criteria, labels, linked issues     |
| Returns      | `{ summary, description, acceptanceCriteria[], labels[], linkedTickets[] }`                                 |
| Auth         | Jira API token from `.env`                                                                                  |
| AC parsing   | Reads `JIRA_AC_SOURCE` env var to locate criteria (description field, custom field, subtasks, or checklist) |

#### `inspect_page`

| Property          | Detail                                                                                                                        |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Input             | `url` or `path` (resolved against BASE_URL), optional `detail` ("summary" or "full")                                          |
| What it does      | Launches headless Playwright with storageState auth, navigates to page, waits for network idle, captures interactive elements |
| Returns (summary) | `{ url, title, interactiveElementCount, forms[], tables[] }` (~200 tokens)                                                    |
| Returns (full)    | `{ url, title, elements[]: { role, name, selector, visible, enabled } }` (~2,000 tokens)                                      |
| Auth check        | Detects session expiry (redirect to /login) and returns `AUTH_EXPIRED` error                                                  |

#### `list_page_objects`

| Property     | Detail                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------ |
| Input        | Optional `filter` (string)                                                                 |
| What it does | Reads `tests/page-objects/*.ts`, parses classes to extract method signatures and selectors |
| Returns      | `{ pageObjects[]: { name, filePath, methods[]: { name, params, returnType } } }`           |

#### `read_conventions`

| Property     | Detail                                                                          |
| ------------ | ------------------------------------------------------------------------------- |
| Input        | Optional `refresh` (boolean)                                                    |
| What it does | Returns a pre-digested convention summary from AGENTS.md + playwright.config.ts |
| Returns      | Compact cheat sheet (~50 lines) covering naming, imports, selectors, structure  |

#### `write_test_file`

| Property   | Detail                                                                          |
| ---------- | ------------------------------------------------------------------------------- |
| Input      | `filePath` (string), `content` (string)                                         |
| Validation | Path must be relative, under `tests/`, ending in `.spec.ts`. No `..` traversal. |
| Returns    | `{ success: true, filePath }`                                                   |

#### `validate_typescript`

| Property     | Detail                                                               |
| ------------ | -------------------------------------------------------------------- |
| Input        | `filePath` (string)                                                  |
| What it does | Runs `npx tsc --noEmit` with 30-second timeout                       |
| Returns      | `{ valid: true }` or `{ valid: false, errors[]: { line, message } }` |

### Execution Tools

#### `run_tests`

| Property     | Detail                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| Input        | `target` (file/directory/tag), optional `project` (chromium/firefox/webkit), optional `headed` (boolean) |
| What it does | Executes Playwright tests via CLI, captures JSON results                                                 |
| Returns      | `{ passed, failed, skipped, flaky, duration, resultPath }`                                               |
| Security     | Target input validated against allowlist pattern (alphanumeric, hyphens, dots, slashes, globs only)      |

#### `get_test_results`

| Property | Detail                                                                       |
| -------- | ---------------------------------------------------------------------------- |
| Input    | Optional `resultPath`, optional `limit` (default 10), `offset`               |
| Returns  | Paginated summary: `{ total, showing, tests[]: { name, status, duration } }` |

#### `get_failure_details`

| Property       | Detail                                                              |
| -------------- | ------------------------------------------------------------------- |
| Input          | `testName` (string)                                                 |
| Returns        | `{ testName, error, screenshotPath, tracePath, classification }`    |
| Classification | BACKEND / FRONTEND / INCONCLUSIVE (using existing error classifier) |

#### `get_coverage_map`

| Property | Detail                                                                  |
| -------- | ----------------------------------------------------------------------- |
| Input    | `ticketId` (string) or none (all tests)                                 |
| Returns  | `{ criteria[]: { id, text, testFiles[], status: "covered" or "gap" } }` |
| Ordering | Gaps listed first (most actionable)                                     |

### Reporting Tools

#### `generate_audit_html`

| Property | Detail                                                                                        |
| -------- | --------------------------------------------------------------------------------------------- |
| Input    | Optional `includeHistory` (boolean)                                                           |
| Returns  | `{ filePath, summary: { coveragePercent, passRate, gapCount } }`                              |
| Contents | Coverage matrix, pass/fail dashboard, per-test details, quality indicators, historical trends |

#### `publish_report`

| Property     | Detail                                                                     |
| ------------ | -------------------------------------------------------------------------- |
| What it does | Commits HTML report to audit-reports/ and triggers GitHub Pages deployment |
| Returns      | `{ url, publishedAt }`                                                     |
| Requires     | Explicit user confirmation (enforced by skill)                             |

### Auth Tools

#### `refresh_auth`

| Property     | Detail                                                          |
| ------------ | --------------------------------------------------------------- |
| What it does | Re-runs auth.setup.ts flow, saves fresh storageState            |
| Returns      | `{ success: true }` — never exposes credentials or session data |

---

## Skills — Hardcoded QA Principles

The agent ships with 5 skills — non-negotiable rules that govern Claude's behavior
when using QA tools. These are authoritative, not suggestions. Claude follows them
unconditionally.

### Skill 1: `qa-principles` (always loaded)

**Loaded when:** Any QA-related conversation.

| Rule                  | Description                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| Traceability          | Every test MUST trace back to a Jira ticket or acceptance criterion. No orphan tests.                      |
| Independence          | Tests MUST NOT depend on each other's execution order or shared state.                                     |
| Determinism           | NEVER use `waitForTimeout`. Use proper assertions that auto-retry.                                         |
| Data isolation        | All test data MUST be prefixed with `[TEST]`. Clean up after runs.                                         |
| Security              | NEVER hardcode credentials. Always use `process.env`.                                                      |
| Selector hierarchy    | Role-based > data-testid > placeholder/label > text content > CSS. NEVER use CSS classes or generated IDs. |
| Coverage completeness | Flag any acceptance criterion without a corresponding test as a COVERAGE GAP.                              |
| No false confidence   | A test with zero assertions or only "is visible" checks MUST be flagged as low-quality.                    |
| AAA pattern           | Every test follows Arrange-Act-Assert. No exceptions.                                                      |
| Step grouping         | Use `test.step()` for logical grouping in reports.                                                         |

### Skill 2: `qa-test-generation`

**Loaded when:** User asks to generate tests for a ticket.

| Rule                    | Description                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| Ticket first            | ALWAYS fetch the Jira ticket first. Never generate tests from vague descriptions alone.    |
| Full criterion coverage | Extract EVERY acceptance criterion. Map each to at least one test case.                    |
| Live inspection         | ALWAYS inspect the live page before choosing selectors. Never guess selectors.             |
| Reuse page objects      | ALWAYS check existing page objects before writing raw locators.                            |
| Naming convention       | Follow the project's naming convention exactly (sequential numbering, .spec.ts extension). |
| Meaningful assertions   | Every test MUST have at least one meaningful assertion beyond element visibility.          |
| Validate before done    | Run `validate_typescript` before declaring any test complete.                              |
| Report coverage         | Present the coverage map to the user after generation: what's covered, what's a gap, why.  |

### Skill 3: `qa-test-execution`

**Loaded when:** User asks to run tests or check results.

| Rule                        | Description                                                                 |
| --------------------------- | --------------------------------------------------------------------------- |
| Headed for new tests        | Run new or modified tests in headed mode first for visual verification.     |
| Structured reporting        | Report: pass count, fail count, skip count, flaky count, total duration.    |
| Evidence before explanation | For every failure: retrieve screenshot, error, and trace BEFORE explaining. |
| Classify failures           | Use error classifier (BACKEND / FRONTEND / INCONCLUSIVE) for every failure. |
| No unverified claims        | NEVER say "test passed" without actually running it and seeing the result.  |
| Flag flaky tests            | If a test is inconsistent: flag it explicitly and suggest stabilization.    |

### Skill 4: `qa-audit-reporting`

**Loaded when:** User asks to generate or publish a report.

| Rule                     | Description                                                                  |
| ------------------------ | ---------------------------------------------------------------------------- |
| Coverage matrix required | ALWAYS include acceptance criteria to test mapping.                          |
| Highlight gaps           | Untested criteria shown as "COVERAGE GAP" with severity.                     |
| Historical context       | Include trend data if previous reports exist.                                |
| Preview first            | Generate report, preview key metrics in conversation, THEN offer to publish. |
| Explicit publish         | NEVER publish a report without explicit user confirmation.                   |

### Skill 5: `qa-page-object-management`

**Loaded when:** User asks to create or update page objects.

| Rule                 | Description                                                                      |
| -------------------- | -------------------------------------------------------------------------------- |
| Check existing first | Verify no existing POM covers the target page before creating a new one.         |
| Constructor pattern  | `constructor(private readonly page: Page)`                                       |
| Selector pattern     | All selectors as `private readonly` class properties.                            |
| Method naming        | Assertions prefixed with `should`. Actions named as verbs (click, fill, search). |
| Chaining             | Methods return `this` for fluent chaining.                                       |

---

## Token Optimization

The MCP server implements 6 strategies to minimize context window consumption.
Without optimization, a single test generation workflow would consume ~35,000 tokens
in tool responses. With optimization, this drops to ~8,000-12,000 tokens.

### Strategy 1: Server-Side Summarization

Every tool compresses raw data before returning it. Claude never sees raw API responses,
full DOM trees, or verbose Jira markup.

### Strategy 2: Tiered Detail Levels

Every tool accepts `detail: "summary" | "full"`. Summary mode (default) returns minimal
data sufficient for reasoning. Full mode only on explicit request.

### Strategy 3: In-Memory Caching

Static data (conventions, page objects, ticket content) cached for the session duration.
Cache hit returns `{ cached: true, unchanged: true }` — near-zero tokens.

### Strategy 4: Structured JSON Output

All responses are compact JSON. No prose, no markdown formatting, no explanatory text
in tool responses.

### Strategy 5: Pagination

List-returning tools support `limit` (default: 10) and `offset`. Claude requests
additional pages only when needed.

### Strategy 6: Composite Context Bundle

`prepare_generation_context` combines 4 tool calls into 1, eliminating redundant
framing overhead and producing a single focused response.

### Token Budget Targets

| Workflow                            | Target (tool responses only) |
| ----------------------------------- | ---------------------------- |
| Generate tests for 1 ticket         | < 12,000 tokens              |
| Run tests + review all failures     | < 8,000 tokens               |
| Generate audit report               | < 10,000 tokens              |
| Full cycle (generate + run + audit) | < 25,000 tokens              |

---

## Reliability & Security

### Auth Session Management

- `inspect_page` and `run_tests` detect session expiry (redirect to `/login`)
  and return a structured `AUTH_EXPIRED` error instead of silently proceeding.
- `refresh_auth` tool re-authenticates without exposing credentials.
- Server validates storageState file exists on startup.

### Error Handling

Every tool returns structured errors, never raw exceptions:

```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable explanation",
  "recoverable": true,
  "suggestion": "What to do next"
}
```

All tool-specific error scenarios are enumerated and handled:
Jira unreachable, ticket not found, staging down, auth expired, TypeScript
compilation timeout, file conflicts, invalid paths, and more.

**Required error handling per tool:**

| Tool                         | Error scenarios                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------- |
| `fetch_jira_ticket`          | Ticket not found (404), Jira unreachable, auth failed (401), rate limited (429) |
| `inspect_page`               | Staging unreachable, auth expired, navigation timeout, page load error          |
| `list_page_objects`          | No page-objects directory found, parse error in a POM file                      |
| `read_conventions`           | AGENTS.md not found, playwright.config.ts not found                             |
| `write_test_file`            | File already exists, path outside tests/, disk write error                      |
| `validate_typescript`        | tsc not found, tsc timeout (30s limit), compilation crash                       |
| `run_tests`                  | Playwright not installed, no tests match target, execution timeout              |
| `get_test_results`           | No results file found (tests haven't been run)                                  |
| `get_failure_details`        | Test name not found in results                                                  |
| `get_coverage_map`           | Jira ticket not fetched yet (no criteria to map against)                        |
| `generate_audit_html`        | No test results available, template file missing                                |
| `publish_report`             | Git not configured, no changes to commit, push failed                           |
| `prepare_generation_context` | Any sub-tool failure (reports which step failed)                                |
| `refresh_auth`               | Login failed (wrong credentials), staging unreachable                           |

### Security

**Path validation:**

- `write_test_file` rejects paths containing `..`, absolute paths, paths outside
  `tests/`, and files not ending in `.spec.ts`.

**Input sanitization:**

- `run_tests` validates target input against an allowlist pattern. Shell
  metacharacters (`;`, `|`, `&`, `$`, backticks) are rejected.

**Credential protection:**

- Tool responses NEVER include API tokens, passwords, cookies, or storageState
  contents.
- Server logs redact sensitive values.

### Jira Field Mapping

Acceptance criteria location is configurable via environment variables:

```env
JIRA_AC_SOURCE=description
JIRA_AC_PATTERN=^\s*[-*]\s*\[?[x ]?\]?\s*(.+)$
```

If no criteria are found, the tool returns a warning rather than failing silently.

---

## Package Structure & Installation

### Repository Structure

```
qa-agent-mcp/
├── README.md                    # Documentation + install prompt
├── package.json
├── tsconfig.json
├── src/
│   ├── server.ts                # MCP server entry point
│   ├── tools/
│   │   ├── fetch-jira-ticket.ts
│   │   ├── inspect-page.ts
│   │   ├── list-page-objects.ts
│   │   ├── read-conventions.ts
│   │   ├── write-test-file.ts
│   │   ├── validate-typescript.ts
│   │   ├── run-tests.ts
│   │   ├── get-test-results.ts
│   │   ├── get-failure-details.ts
│   │   ├── get-coverage-map.ts
│   │   ├── generate-audit-html.ts
│   │   ├── publish-report.ts
│   │   ├── refresh-auth.ts
│   │   └── prepare-generation-context.ts
│   └── utils/
│       ├── jira-client.ts
│       ├── playwright-inspector.ts
│       ├── coverage-mapper.ts
│       ├── html-renderer.ts
│       ├── cache.ts
│       └── sanitizer.ts
├── skills/
│   ├── qa-principles/
│   │   └── SKILL.md
│   ├── qa-test-generation/
│   │   └── SKILL.md
│   ├── qa-test-execution/
│   │   └── SKILL.md
│   ├── qa-audit-reporting/
│   │   └── SKILL.md
│   └── qa-page-object-management/
│       └── SKILL.md
└── templates/
    ├── audit-report.html
    └── coverage-matrix.html
```

### Installation

Team members install by opening Claude Code and running a single prompt:

> "Install the QA agent from github.com/yourorg/qa-agent-mcp"

Claude reads the README, clones the repo, runs `npm install && npm run build`,
copies skills to `.config/opencode/skills/qa-agent/`, and registers the MCP server
in the Claude Code configuration. Total setup time: ~5 minutes.

---

## Environment & Resources

### New Environment Variables

```env
# Jira Cloud
JIRA_BASE_URL=https://yourcompany.atlassian.net
JIRA_EMAIL=your-email@company.com
JIRA_API_TOKEN=your-jira-api-token
JIRA_AC_SOURCE=description
JIRA_AC_PATTERN=^\s*[-*]\s*\[?[x ]?\]?\s*(.+)$
```

### Existing Variables (reused)

```env
BASE_URL=https://staging.wastehero.io
TEST_USER_EMAIL=test-user@example.com
TEST_USER_PASSWORD=test-password
```

### Resource Costs

| Resource                  | Cost                   | Purpose                           |
| ------------------------- | ---------------------- | --------------------------------- |
| GitHub Pages              | Free                   | Host HTML audit reports           |
| GitHub Actions            | Free (2,000 min/month) | CI test runs, report deployment   |
| Jira Cloud API token      | Free                   | Fetch ticket details              |
| Claude subscription       | Existing               | AI reasoning (no additional cost) |
| Playwright                | Free (npm)             | Test execution + DOM inspection   |
| @modelcontextprotocol/sdk | Free (npm)             | MCP server framework              |
| **Total additional cost** | **$0**                 |                                   |

---

## Future Expansion

These capabilities can be added as new MCP tools without architectural changes.
Deferred from v1 for scope control.

### Near-Term (v1.x)

| Capability                   | Description                                                     |
| ---------------------------- | --------------------------------------------------------------- |
| Rate limiting / throttling   | Request queuing for Jira API and staging environment protection |
| Selector stability scoring   | Score selectors by reliability (role-based = high, CSS = low)   |
| Concurrent usage handling    | File-level locking to prevent sequential numbering conflicts    |
| Project structure validation | Startup check that expected files/directories exist             |

### Medium-Term (v2)

| Capability             | Description                                                     |
| ---------------------- | --------------------------------------------------------------- |
| `analyze_test_failure` | Deep-dive into failure root cause with trace analysis           |
| `fix_broken_test`      | Detect stale selectors, propose page object updates             |
| `update_page_object`   | Add new methods to existing POM classes                         |
| Degraded/offline mode  | Work from cached data when Jira or staging is unavailable       |
| Usage metrics logging  | Track generation success rate, retry frequency, coverage trends |

### Long-Term (v3)

| Capability              | Description                                                 |
| ----------------------- | ----------------------------------------------------------- |
| `notify_slack`          | Post summaries to Slack channels                            |
| `create_jira_bug`       | Auto-file bugs when tests detect regressions                |
| `suggest_missing_tests` | Analyze app pages and propose tests that don't exist yet    |
| Test data seeding       | Verify and create required test data in staging             |
| Multi-role testing      | Manage multiple storageState files for different user roles |

---

## Open Questions

These must be resolved before implementation begins:

1. **Jira acceptance criteria format** — Are acceptance criteria in the description
   body, a custom field, subtasks, or a checklist plugin? Determines parsing logic.

2. **Page object auto-generation** — When no POM exists for a target page, should
   the agent create one automatically, or flag it and ask the user?

3. **Sequential file numbering** — Should `write_test_file` auto-detect the next
   available number (e.g., FR-020-024.spec.ts), or require the user to specify?

4. **GitHub Pages repository** — Same repo as the test suite, or a separate
   `qa-reports` repo for the published HTML?

---

## Risk Assessment

| Risk                                              | Likelihood | Impact | Mitigation                                                                                          |
| ------------------------------------------------- | ---------- | ------ | --------------------------------------------------------------------------------------------------- |
| Staging app DOM changes break generated selectors | High       | Medium | Selector hierarchy enforced (role-based first); inspect_page always runs fresh                      |
| Jira acceptance criteria not parseable            | Medium     | High   | Configurable field mapping; manual fallback if parsing fails                                        |
| Session expiry during long workflows              | Medium     | Low    | Auth detection + refresh_auth tool                                                                  |
| MCP protocol breaking changes                     | Low        | Medium | Pin @modelcontextprotocol/sdk version; update on schedule                                           |
| Generated tests have false positives              | Medium     | Medium | validate_typescript catches type errors; skill enforces meaningful assertions; human review in loop |
| Token budget exceeded for large tickets           | Low        | Low    | Tiered detail + pagination + composite tool keep responses compact                                  |

---

## Timeline Estimate

| Phase                                           | Duration      | Deliverable                                                                                                                            |
| ----------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Phase 1:** Core MCP server + generation tools | 1-2 weeks     | fetch_jira_ticket, inspect_page, list_page_objects, read_conventions, write_test_file, validate_typescript, prepare_generation_context |
| **Phase 2:** Execution tools + error handling   | 1 week        | run_tests, get_test_results, get_failure_details, get_coverage_map, refresh_auth                                                       |
| **Phase 3:** Reporting + HTML audit             | 1 week        | generate_audit_html, publish_report, HTML templates, GitHub Pages setup                                                                |
| **Phase 4:** Skills + packaging + documentation | 3-5 days      | All 5 SKILL.md files, README install prompt, team onboarding guide                                                                     |
| **Phase 5:** Testing + iteration                | 1 week        | Dogfooding against real tickets, adjusting prompts and tool responses                                                                  |
| **Total**                                       | **4-6 weeks** | Production-ready QA agent                                                                                                              |

---

## Conclusion

The QA Agent MCP Server transforms our test creation process from a manual, error-prone
task into a guided, AI-assisted workflow that enforces coverage, consistency, and quality.
It integrates into our existing toolchain (Jira, Playwright, GitHub, Claude) at zero
additional cost, and is designed to expand incrementally as our QA needs evolve.

The hardcoded skills ensure that the agent doesn't just generate code — it generates
**correct, convention-following, coverage-complete** test suites that any team member
can audit and trust.
