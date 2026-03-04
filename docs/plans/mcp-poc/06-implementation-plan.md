# QA Agent MCP Server — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a working MCP server with 13 tools and 6 agent skills that can run Workflow 1 (Full Test Generation Pipeline) end-to-end against a real Jira ticket.

**Architecture:** Separate `qa-agent-mcp/` package at project root with its own `package.json` and `tsconfig.json`. The MCP server uses `@modelcontextprotocol/sdk` v2 with `StdioServerTransport`. Tools are registered via `server.registerTool()` with Zod v4 schemas. Agent skills are SKILL.md files installed to `~/.config/opencode/skills/qa-agent/`. The server imports reusable code from the parent project's `lib/` directory via relative paths.

**Tech Stack:** Node.js 18+, TypeScript 5.3, @modelcontextprotocol/sdk (latest), Zod v4, Playwright 1.58, tsx 4.21

**Verification:** No unit tests. The MCP server is validated by running Workflow 1 end-to-end on a real Jira ticket. If the pipeline produces passing spec files, the tools work.

**Reference docs:**

- [01-architecture.md](./01-architecture.md) — System design
- [02-agent-specifications.md](./02-agent-specifications.md) — Agent contracts
- [04-technology-reference.md](./04-technology-reference.md) — Package structure, config patterns

---

## Table of Contents

- [Phase 1: Project Skeleton](#phase-1-project-skeleton) (Tasks 1–3)
- [Phase 2: Shared Utilities](#phase-2-shared-utilities) (Tasks 4–8)
- [Phase 3: Simple Tools](#phase-3-simple-tools) (Tasks 9–13)
- [Phase 4: External Integration Tools](#phase-4-external-integration-tools) (Tasks 14–18)
- [Phase 5: Execution Tools](#phase-5-execution-tools) (Tasks 19–21)
- [Phase 6: Reporting Tools](#phase-6-reporting-tools) (Tasks 22–23)
- [Phase 7: Agent Skills](#phase-7-agent-skills) (Tasks 24–29)
- [Phase 8: Integration & Registration](#phase-8-integration--registration) (Tasks 30–31)

---

## Phase 1: Project Skeleton

### Task 1: Initialize the package

**Files:**

- Create: `qa-agent-mcp/package.json`
- Create: `qa-agent-mcp/.env.example`
- Create: `qa-agent-mcp/.gitignore`
- Create: `qa-agent-mcp/tsconfig.json`

**package.json:**

```json
{
  "name": "qa-agent-mcp",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "tsx src/server.ts",
    "dev": "tsx watch src/server.ts",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "latest",
    "zod": "^3.25.0",
    "dotenv": "^16.4.5"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.3.3",
    "tsx": "^4.21.0"
  }
}
```

**tsconfig.json:**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "resolveJsonModule": true,
    "types": ["node"],
    "baseUrl": ".",
    "paths": {
      "@lib/*": ["../lib/*"],
      "@tests/*": ["../tests/*"]
    }
  },
  "include": ["src/"],
  "exclude": ["node_modules", "dist"]
}
```

**Run:** `cd qa-agent-mcp && npm install`
**Verify:** `npm ls --depth=0` shows @modelcontextprotocol/sdk, zod, dotenv

---

### Task 2: Create MCP server entry point

**Files:**

- Create: `qa-agent-mcp/src/server.ts`

Minimal server that starts on stdio and responds to MCP handshake. Tools are registered as they are implemented.

**Verify:** `echo '{"jsonrpc":"2.0","method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"test","version":"0.1.0"}},"id":1}' | npx tsx src/server.ts` returns JSON response.

---

### Task 3: Create directory structure

**Files:**

- Create: `qa-agent-mcp/src/tools/` directory
- Create: `qa-agent-mcp/src/utils/` directory

---

## Phase 2: Shared Utilities

### Task 4: Structured error types — `src/utils/errors.ts`

`ToolError`, `ValidationError`, `ExternalServiceError` — each includes tool name for traceability. `toToolResult()` method formats for MCP error responses.

### Task 5: Stderr logger — `src/utils/logger.ts`

`createLogger(prefix)` → `{ debug, info, warn, error }`. All output goes to stderr (stdout reserved for MCP JSON-RPC). Supports log level filtering.

### Task 6: In-memory session cache — `src/utils/cache.ts`

`SessionCache` class with `get/set/has/delete/clear` and optional TTL. Singleton `cache` export. Lives for the duration of the MCP server process.

### Task 7: Input sanitizer — `src/utils/sanitizer.ts`

`sanitizePath(inputPath, projectRoot)` — resolves and validates path is within project root. `sanitizeTicketId(id)` — validates Jira ticket ID format. Throws on path traversal.

### Task 8: Tool response helpers — `src/utils/responses.ts`

`success(text)`, `error(text)`, `jsonResult(data)` — consistent MCP `CallToolResult` builders.

---

## Phase 3: Simple Tools

Tools that only read the filesystem — no external APIs, no browser.

### Task 9: `read_conventions` — `src/tools/read-conventions.ts`

Reads AGENTS.md, extracts selectors hierarchy, test patterns, naming conventions, import order. Returns compact JSON summary. Cached.

### Task 10: `list_page_objects` — `src/tools/list-page-objects.ts`

Scans `tests/page-objects/*.ts`, parses each file for class name, async methods, and private selector properties. Returns structured summary. Cached.

### Task 11: `write_test_file` — `src/tools/write-test-file.ts`

Secure file writer. Validates: path within `tests/`, ends with `.spec.ts`, no path traversal. Creates directories as needed. Overwrite protection (opt-in).

### Task 12: `validate_typescript` — `src/tools/validate-typescript.ts`

Runs `npx tsc --noEmit --pretty false` on specified files. Parses output into structured `{ valid, errorCount, errors[] }`.

### Task 13: `get_coverage_map` — `src/tools/get-coverage-map.ts` + `src/utils/coverage-mapper.ts`

Maps acceptance criteria to test files by scanning test file comments/titles for AC references. Returns coverage percentage, covered/gap entries.

---

## Phase 4: External Integration Tools

### Task 14: Jira client utility — `src/utils/jira-client.ts`

Native `fetch`-based Jira REST API client. `parseAcceptanceCriteria(description)` extracts bullet-point and checkbox-style ACs. `fetchJiraTicket(ticketId)` calls REST API v3 with Basic auth. Handles Atlassian Document Format (ADF) flattening.

### Task 15: `fetch_jira_ticket` — `src/tools/fetch-jira-ticket.ts`

Tool wrapper around Jira client. Validates ticket ID, checks cache, returns parsed ticket with ACs.

### Task 16: Playwright inspector utility — `src/utils/playwright-inspector.ts`

Launches headless Chromium, navigates to page with storageState, extracts interactive elements via accessibility tree, forms, tables. Dynamic `import('playwright')` to avoid hard dependency. Detects auth expiry (redirect to /login).

### Task 17: `inspect_page` — `src/tools/inspect-page.ts`

Tool wrapper around Playwright inspector. Cached. Returns AUTH_EXPIRED error if session expired.

### Task 18: `refresh_auth` — `src/tools/refresh-auth.ts`

Re-runs login flow via headless Playwright. Fills email/password from env vars, saves fresh storageState file.

---

## Phase 5: Execution Tools

### Task 19: `run_tests` — `src/tools/run-tests.ts`

Spawns `npx playwright test` with JSON reporter. Accepts targets (files/dirs), project, headed, grep options. Parses JSON output into `{ total, passed, failed, flaky, skipped, duration, failures[] }`. 5-minute timeout.

### Task 20: `get_test_results` — `src/tools/get-test-results.ts`

Reads Playwright JSON report and test context files. Dynamically imports `lib/reporters/test-reporter.ts` for `loadPlaywrightResults()`, `processResults()`, `groupByFr()`. Returns structured summary grouped by FR.

### Task 21: `get_failure_details` — `src/tools/get-failure-details.ts`

Loads test context JSON for a specific test ID. Dynamically imports `lib/reporters/error-classifier.ts` for `classifyError()`. Returns BACKEND/FRONTEND/INCONCLUSIVE classification with evidence.

---

## Phase 6: Reporting Tools

### Task 22: `generate_audit_html` — `src/tools/generate-audit-html.ts`

Generates dark-themed HTML audit report with coverage matrix, pass/fail dashboard, metrics cards. Writes to `audit-reports/{ticketId}/index.html`.

### Task 23: `publish_report` — `src/tools/publish-report.ts`

PoC stub — reports are local-only. Logs that publishing would happen. GitHub Pages integration deferred to post-PoC.

---

## Phase 7: Agent Skills

All skills installed to `~/.config/opencode/skills/qa-agent/`.

### Task 24: `qa-orchestrator` skill

Central coordinator. Detects intent → selects workflow → dispatches agents via Task tool → marshalls data between agents → presents results. Never calls MCP tools directly.

### Task 25: `qa-analysis` skill

Tools: `fetch_jira_ticket`, `read_conventions`. Extracts all ACs, suggests file structure, loads conventions. Never invents ACs.

### Task 26: `qa-inspector` skill

Tools: `inspect_page`, `list_page_objects`, `refresh_auth`. Inspects live page, maps selectors (role > testid > placeholder > text), handles auth expiry.

### Task 27: `qa-generator` skill + `test-template.md`

Tools: `write_test_file`, `validate_typescript`, `read_conventions`. Generates .spec.ts files following AAA pattern, test.step(), reuses POMs, validates with tsc, retries up to 3 times.

### Task 28: `qa-executor` skill

Tools: `run_tests`, `get_test_results`, `get_failure_details`, `get_coverage_map`. Runs tests, classifies every failure, flags flaky tests.

### Task 29: `qa-reporter` skill

Tools: `generate_audit_html`, `publish_report`. Generates HTML report, previews metrics before publishing, requires user confirmation.

---

## Phase 8: Integration & Registration

### Task 30: Register MCP server in opencode.json

Add `qa-agent` entry under `mcp` key:

```json
"qa-agent": {
  "type": "local",
  "command": ["npx", "tsx", "C:/Users/yahya/Desktop/Cypress/qa-agent-mcp/src/server.ts"],
  "env": { "NODE_ENV": "development" }
}
```

### Task 31: End-to-end smoke test

Start new Claude Code session. Say "Generate tests for [ticket-id]". Verify:

- Orchestrator detects intent → Workflow 1
- All 5 agents dispatched in sequence
- Test files generated, validated, executed
- Report produced
- Results summary presented

---

## Summary

| Phase              | Tasks | Key Output                                                                                  |
| ------------------ | ----- | ------------------------------------------------------------------------------------------- |
| 1. Skeleton        | 1–3   | MCP server running on stdio                                                                 |
| 2. Utilities       | 4–8   | errors, logger, cache, sanitizer, responses                                                 |
| 3. Simple Tools    | 9–13  | read_conventions, list_page_objects, write_test_file, validate_typescript, get_coverage_map |
| 4. External Tools  | 14–18 | fetch_jira_ticket, inspect_page, refresh_auth                                               |
| 5. Execution Tools | 19–21 | run_tests, get_test_results, get_failure_details                                            |
| 6. Reporting       | 22–23 | generate_audit_html, publish_report (stub)                                                  |
| 7. Skills          | 24–29 | 6 SKILL.md files                                                                            |
| 8. Integration     | 30–31 | opencode.json registration, E2E smoke test                                                  |

**Total: 31 tasks, estimated 3–4 hours of implementation time.**
