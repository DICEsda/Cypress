# QA Agent MCP Server — Sequence Diagrams

> Companion document to [01-architecture.md](./01-architecture.md).
> All PlantUML source code is in [05-diagrams.puml](./05-diagrams.puml).

---

## Table of Contents

1. [Workflow 1: Full Test Generation Pipeline](#workflow-1-full-test-generation-pipeline)
2. [Workflow 2: Execute and Report](#workflow-2-execute-and-report)
3. [Workflow 3: Inspect and Analyze](#workflow-3-inspect-and-analyze)
4. [Workflow 4: Fix Failing Tests](#workflow-4-fix-failing-tests)
5. [Workflow 5: Coverage Audit](#workflow-5-coverage-audit)
6. [Error Scenarios](#error-scenarios)

---

## Workflow 1: Full Test Generation Pipeline

**Trigger:** "Generate tests for PD-043"
**Agents:** Orchestrator → Analysis → Inspector → Generator → Executor → Reporter
**Estimated Duration:** ~15 minutes

**[Diagram 8: workflow-1-full-pipeline]** — Full end-to-end sequence across all 6 agents
and the MCP server, with interactions to Jira Cloud, WasteHero Staging, and the filesystem.

### Sequence Summary

| Phase                        | Agent        | MCP Tools Called                                                           | External Services             | Output                           |
| ---------------------------- | ------------ | -------------------------------------------------------------------------- | ----------------------------- | -------------------------------- |
| **1. User Request**          | Orchestrator | —                                                                          | —                             | Workflow plan presented to user  |
| **2. Requirements Analysis** | Analysis     | `fetch_jira_ticket`, `read_conventions`                                    | Jira Cloud, Filesystem        | 8 ACs parsed, conventions loaded |
| **3. Page Inspection**       | Inspector    | `inspect_page`, `list_page_objects`                                        | WasteHero Staging, Filesystem | 23 elements, 2 existing POMs     |
| **4. Test Generation**       | Generator    | `write_test_file` (x8), `validate_typescript` (x8)                         | Filesystem                    | 8 .spec.ts files, all valid      |
| **5. Test Execution**        | Executor     | `run_tests`, `get_test_results`, `get_failure_details`, `get_coverage_map` | Playwright Runtime            | 7 passed, 1 failed (FRONTEND)    |
| **6. Report Generation**     | Reporter     | `generate_audit_html`, `publish_report`                                    | GitHub Pages                  | HTML report published            |

### Key Interactions

- **Phase 4 (Generation)** includes a retry loop: if `validate_typescript` fails, the
  Generator Agent fixes the TypeScript errors and re-validates (up to 3 attempts)
- **Phase 5 (Execution)** loops through each failed test calling `get_failure_details`
  for classification
- **Phase 6 (Reporting)** requires explicit user confirmation before calling `publish_report`

---

## Workflow 2: Execute and Report

**Trigger:** "Run tests for FR-020 and give me a report"
**Agents:** Orchestrator → Executor → Reporter
**Estimated Duration:** ~5 minutes

**[Diagram 9: workflow-2-execute-report]** — Shorter sequence with only Executor and
Reporter agents. Executor runs tests, classifies 2 failures, then Reporter generates
an HTML report.

### Sequence Summary

| Phase         | Agent    | MCP Tools Called                                            | Output                                   |
| ------------- | -------- | ----------------------------------------------------------- | ---------------------------------------- |
| **Execution** | Executor | `run_tests`, `get_test_results`, `get_failure_details` (x2) | 21 passed, 2 failed (BACKEND + FRONTEND) |
| **Report**    | Reporter | `generate_audit_html`                                       | Pass rate: 91.3%, report ready           |

### Key Interactions

- Executor retrieves evidence for each failure before reporting to Orchestrator
- Orchestrator presents results and asks user before publishing report

---

## Workflow 3: Inspect and Analyze

**Trigger:** "What's on the customers page? What can we test?"
**Agents:** Orchestrator → Inspector
**Estimated Duration:** ~2 minutes

**[Diagram 10: workflow-3-inspect]** — Single-agent workflow. Inspector captures the
live page, checks existing POMs, and returns a structured analysis of testable areas
and untested gaps.

### Sequence Summary

| Phase          | Agent     | MCP Tools Called                                  | External Services | Output                                |
| -------------- | --------- | ------------------------------------------------- | ----------------- | ------------------------------------- |
| **Inspection** | Inspector | `inspect_page` (full detail), `list_page_objects` | WasteHero Staging | 45 elements, 2 forms, 1 table, 2 POMs |

### Key Interactions

- Inspector requests `detail: "full"` for comprehensive element capture
- Filters `list_page_objects` by "Customer" to find relevant POMs
- Returns suggestions for untested areas (search form, pagination, export button)

---

## Workflow 4: Fix Failing Tests

**Trigger:** "Why are FR-020 tests failing? Help me fix them."
**Agents:** Orchestrator → Executor → Inspector → Generator → Executor (verify)
**Estimated Duration:** ~5 minutes

**[Diagram 11: workflow-4-fix-failures]** — Diagnostic and repair workflow with 4 phases:
diagnose failures, re-inspect page for new selectors, generate fix, and verify the fix.

### Sequence Summary

| Phase            | Agent     | MCP Tools Called                         | Output                                                                 |
| ---------------- | --------- | ---------------------------------------- | ---------------------------------------------------------------------- |
| **Diagnose**     | Executor  | `run_tests`, `get_failure_details` (x2)  | 2 failures classified: BACKEND (500 error) + FRONTEND (stale selector) |
| **Re-inspect**   | Inspector | `inspect_page` (full detail)             | New selector found for removed element                                 |
| **Generate Fix** | Generator | `write_test_file`, `validate_typescript` | Updated test file with new selector                                    |
| **Verify**       | Executor  | `run_tests` (single file)                | Fixed test now passes                                                  |

### Key Interactions

- Orchestrator presents diagnosis and lets user choose which failures to fix
- BACKEND failure (500 error) is flagged as "not a test issue — backend bug"
- FRONTEND failure (stale selector) is auto-fixable: Inspector finds new selector,
  Generator writes the fix, Executor verifies it passes
- Only fixable failures are addressed; backend issues are reported for the team

---

## Workflow 5: Coverage Audit

**Trigger:** "Generate a coverage report for PD-042"
**Agents:** Orchestrator → Analysis → Executor → Reporter
**Estimated Duration:** ~8 minutes

**[Diagram 12: workflow-5-coverage-audit]** — Three-phase audit: fetch requirements from
Jira, run existing tests and map coverage, then generate an HTML report with gap analysis.

### Sequence Summary

| Phase                  | Agent    | MCP Tools Called                                            | Output                             |
| ---------------------- | -------- | ----------------------------------------------------------- | ---------------------------------- |
| **Fetch Requirements** | Analysis | `fetch_jira_ticket`                                         | 30 acceptance criteria from PD-042 |
| **Execute & Map**      | Executor | `run_tests`, `get_coverage_map`, `get_failure_details` (x2) | 25/30 covered, 5 gaps, 2 failures  |
| **Generate Report**    | Reporter | `generate_audit_html` (with history)                        | Coverage: 83.3%, Pass rate: 88.9%  |

### Key Interactions

- Analysis Agent fetches the full ticket to get all 30 acceptance criteria
- Executor maps existing tests to ACs, identifying 5 coverage gaps by name
- Reporter includes historical trend data (`includeHistory: true`)
- Final output lists specific gap names for actionable follow-up

---

## Error Scenarios

### Scenario: Jira Unreachable

**[Diagram 13: error-jira-unreachable]** — Analysis Agent receives JIRA_UNREACHABLE error
from MCP server. Orchestrator presents 3 recovery options to the user: retry, provide ACs
manually, or cancel.

**Recovery Options:**

| Option         | Description                                                       |
| -------------- | ----------------------------------------------------------------- |
| **Retry**      | User checks network, Orchestrator re-dispatches Analysis Agent    |
| **Manual ACs** | User provides acceptance criteria as text, Analysis Agent skipped |
| **Cancel**     | Workflow aborted, no changes made                                 |

---

### Scenario: Auth Expired Mid-Workflow

**[Diagram 14: error-auth-expired]** — Inspector Agent detects AUTH_EXPIRED when the MCP
server's headless browser is redirected to /login. Inspector automatically calls
`refresh_auth` to re-authenticate, then retries the page inspection. User never sees
the error.

**Recovery Flow:**

1. `inspect_page` returns `AUTH_EXPIRED`
2. Agent calls `refresh_auth` (re-runs `auth.setup.ts`)
3. On success: retry `inspect_page` with fresh session
4. On failure: return structured error to Orchestrator

---

### Scenario: TypeScript Validation Failure

**[Diagram 15: error-typescript-validation]** — Generator Agent's self-healing cycle.
After writing a test file, `validate_typescript` reports a type error (wrong POM method
name). Generator fixes the code and re-validates. Shows the write-validate-fix loop
with max 3 attempts.

**Self-Healing Steps:**

1. `write_test_file` succeeds
2. `validate_typescript` returns errors (e.g., "Property 'selectCategory' does not exist")
3. Generator identifies fix (correct method name from POM: `filterByCategory`)
4. Re-writes file with fix
5. Re-validates — passes on first retry

---

## Diagram Rendering

All diagram source code is in [05-diagrams.puml](./05-diagrams.puml). Render using:

1. **VS Code:** PlantUML extension (`jebbs.plantuml`) — renders inline
2. **CLI:** `java -jar plantuml.jar docs/plans/mcp-poc/05-diagrams.puml`
3. **Online:** Copy individual `@startuml`/`@enduml` blocks into [plantuml.com](https://www.plantuml.com/plantuml/uml)
4. **npm:** `npx plantuml` (requires Java runtime)
