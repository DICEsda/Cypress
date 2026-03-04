# QA Agent MCP Server — Technology Reference

> Companion document to [01-architecture.md](./01-architecture.md).
> Detailed technology stack, package structure, configuration, and build setup.

---

## Table of Contents

1. [Technology Stack Detail](#technology-stack-detail)
2. [Package Structure](#package-structure)
3. [MCP Server Configuration](#mcp-server-configuration)
4. [Skill Registration](#skill-registration)
5. [Environment Configuration](#environment-configuration)
6. [Reusable Existing Code](#reusable-existing-code)
7. [Build and Development](#build-and-development)
8. [Deployment Architecture](#deployment-architecture)

---

## Technology Stack Detail

### Core Runtime

**[Diagram 16: tech-stack-detail]** — Grouped view of all technologies organized by
category: Runtime (Node.js, TypeScript, tsx), MCP Framework (@modelcontextprotocol/sdk,
Zod), Testing & Inspection (Playwright, existing test-reporter), External APIs (Jira
Cloud, GitHub Pages), and Agent System (Claude Code Skills, Task Tool). Each box shows
the technology name, version, and specific role. See [05-diagrams.puml](./05-diagrams.puml).

### Dependency Table

| Package                     | Version | Category | Purpose                                            | License    |
| --------------------------- | ------- | -------- | -------------------------------------------------- | ---------- |
| `@modelcontextprotocol/sdk` | latest  | Core     | MCP server framework, tool registration            | MIT        |
| `zod`                       | v4      | Core     | Schema validation for tool inputs/outputs          | MIT        |
| `dotenv`                    | ^16.4.5 | Core     | Environment variable loading                       | BSD-2      |
| `@playwright/test`          | ^1.58.2 | Testing  | Browser automation, DOM inspection, test execution | Apache-2.0 |
| `typescript`                | ^5.3.3  | Dev      | Type checking, compilation                         | Apache-2.0 |
| `tsx`                       | ^4.21.0 | Dev      | Direct TypeScript execution                        | MIT        |

### What We DON'T Need

| Technology                      | Why Not                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| **LangChain / LangGraph**       | Claude's native MCP tool-calling handles orchestration. No abstraction layer needed. |
| **Express / Fastify**           | MCP uses stdio transport, not HTTP. No web server required.                          |
| **Database (Postgres, SQLite)** | Session state lives in Claude Code's context. No persistence layer needed for PoC.   |
| **Redis**                       | No caching layer needed — MCP server uses in-memory caching per session.             |
| **Docker**                      | Runs natively on developer machines. No containerization for PoC.                    |
| **Anthropic API key**           | Agents run as Claude Code sub-agents. No direct API calls.                           |

---

## Package Structure

```
qa-agent-mcp/
├── package.json                     # Dependencies + scripts
├── tsconfig.json                    # TypeScript configuration
├── .env.example                     # Environment template
├── README.md                        # Setup instructions + install prompt
│
├── src/
│   ├── server.ts                    # MCP server entry point
│   │                                # Creates McpServer, registers tools,
│   │                                # connects StdioServerTransport
│   │
│   ├── tools/                       # One file per MCP tool
│   │   ├── fetch-jira-ticket.ts     # Jira REST API integration
│   │   ├── inspect-page.ts          # Playwright headless page capture
│   │   ├── list-page-objects.ts     # POM file parser
│   │   ├── read-conventions.ts      # AGENTS.md + config digester
│   │   ├── write-test-file.ts       # Secure file writer
│   │   ├── validate-typescript.ts   # tsc --noEmit runner
│   │   ├── run-tests.ts             # Playwright test executor
│   │   ├── get-test-results.ts      # Result file reader
│   │   ├── get-failure-details.ts   # Error classifier integration
│   │   ├── get-coverage-map.ts      # AC ↔ test mapper
│   │   ├── generate-audit-html.ts   # HTML report renderer
│   │   ├── publish-report.ts        # Git commit + push
│   │   └── refresh-auth.ts          # Auth session refresher
│   │
│   └── utils/                       # Shared utilities
│       ├── jira-client.ts           # Jira API wrapper (fetch-based)
│       ├── playwright-inspector.ts  # Browser launch + DOM extraction
│       ├── coverage-mapper.ts       # AC ↔ test file mapping logic
│       ├── html-renderer.ts         # Template-based HTML generation
│       ├── cache.ts                 # In-memory session cache (Map)
│       ├── sanitizer.ts             # Input validation + path safety
│       ├── errors.ts                # Structured error types
│       └── logger.ts                # stderr logging (stdout = MCP)
│
├── skills/                          # Agent skill definitions
│   ├── qa-orchestrator/
│   │   └── SKILL.md
│   ├── qa-analysis/
│   │   └── SKILL.md
│   ├── qa-inspector/
│   │   └── SKILL.md
│   ├── qa-generator/
│   │   ├── SKILL.md
│   │   └── test-template.md
│   ├── qa-executor/
│   │   └── SKILL.md
│   └── qa-reporter/
│       └── SKILL.md
│
└── templates/                       # HTML report templates
    ├── audit-report.html            # Main report template
    └── coverage-matrix.html         # Coverage table partial
```

### File Responsibilities

**[Diagram 17: file-responsibilities]** — Class diagram showing the relationship between
`server.ts` (entry point), `tools/` (4 representative tool files with input/output specs),
and `utils/` (4 utility classes: jira-client, playwright-inspector, cache, sanitizer).
Arrows show server registers tools, tools use utils. See [05-diagrams.puml](./05-diagrams.puml).

---

## MCP Server Configuration

### server.ts Entry Point Pattern

```typescript
import { McpServer, StdioServerTransport } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import 'dotenv/config';

// Import tool handlers
import { registerFetchJiraTicket } from './tools/fetch-jira-ticket.js';
import { registerInspectPage } from './tools/inspect-page.js';
import { registerListPageObjects } from './tools/list-page-objects.js';
import { registerReadConventions } from './tools/read-conventions.js';
import { registerWriteTestFile } from './tools/write-test-file.js';
import { registerValidateTypescript } from './tools/validate-typescript.js';
import { registerRunTests } from './tools/run-tests.js';
import { registerGetTestResults } from './tools/get-test-results.js';
import { registerGetFailureDetails } from './tools/get-failure-details.js';
import { registerGetCoverageMap } from './tools/get-coverage-map.js';
import { registerGenerateAuditHtml } from './tools/generate-audit-html.js';
import { registerPublishReport } from './tools/publish-report.js';
import { registerRefreshAuth } from './tools/refresh-auth.js';

const server = new McpServer(
  {
    name: 'qa-agent',
    version: '0.1.0',
  },
  {
    capabilities: { logging: {} },
  }
);

// Register all tools
registerFetchJiraTicket(server);
registerInspectPage(server);
registerListPageObjects(server);
registerReadConventions(server);
registerWriteTestFile(server);
registerValidateTypescript(server);
registerRunTests(server);
registerGetTestResults(server);
registerGetFailureDetails(server);
registerGetCoverageMap(server);
registerGenerateAuditHtml(server);
registerPublishReport(server);
registerRefreshAuth(server);

// Connect via stdio
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('QA Agent MCP Server running on stdio');
```

### Tool Registration Pattern

Each tool file exports a `register*` function:

```typescript
// tools/fetch-jira-ticket.ts
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { JiraClient } from '../utils/jira-client.js';
import { cache } from '../utils/cache.js';

export function registerFetchJiraTicket(server: McpServer): void {
  server.registerTool(
    'fetch_jira_ticket',
    {
      title: 'Fetch Jira Ticket',
      description: 'Fetch a Jira ticket and extract acceptance criteria',
      inputSchema: z.object({
        ticketId: z.string().describe('Jira ticket ID (e.g., PD-043)'),
        refresh: z.boolean().optional().describe('Bypass cache'),
      }),
    },
    async ({ ticketId, refresh }) => {
      // Check cache
      const cacheKey = `jira:${ticketId}`;
      if (!refresh && cache.has(cacheKey)) {
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ cached: true, ...cache.get(cacheKey) }),
            },
          ],
        };
      }

      // Fetch from Jira
      const client = new JiraClient();
      const ticket = await client.getTicket(ticketId);

      // Cache and return
      cache.set(cacheKey, ticket);
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify(ticket),
          },
        ],
      };
    }
  );
}
```

### Claude Code Registration (opencode.json)

The MCP server is registered in `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "chrome-devtools": {
      "type": "local",
      "command": ["npx", "-y", "chrome-devtools-mcp@latest"]
    },
    "context7": {
      "type": "remote",
      "url": "https://mcp.context7.com/mcp"
    },
    "qa-agent": {
      "type": "local",
      "command": ["npx", "tsx", "C:/Users/yahya/Desktop/Cypress/qa-agent-mcp/src/server.ts"],
      "env": {
        "NODE_ENV": "development"
      }
    }
  }
}
```

---

## Skill Registration

Skills are installed to `~/.config/opencode/skills/qa-agent/`:

```
~/.config/opencode/skills/
├── superpowers/          # Existing skills (14 skills)
│   ├── brainstorming/
│   ├── test-driven-development/
│   └── ...
└── qa-agent/             # NEW: QA agent skills
    ├── qa-orchestrator/
    │   └── SKILL.md
    ├── qa-analysis/
    │   └── SKILL.md
    ├── qa-inspector/
    │   └── SKILL.md
    ├── qa-generator/
    │   ├── SKILL.md
    │   └── test-template.md
    ├── qa-executor/
    │   └── SKILL.md
    └── qa-reporter/
        └── SKILL.md
```

### Skill Discovery

Claude Code discovers skills by scanning the skills directory. Each SKILL.md has frontmatter:

```yaml
---
name: qa-orchestrator
description: Use when the user asks to generate tests, run tests, inspect pages, audit coverage, or any QA-related task involving the WasteHero staging application
---
```

The `using-superpowers` meta-skill (already installed) handles the loading flow:

1. User message received
2. Claude checks if any skill description matches
3. Invokes the `Skill` tool to load the matching SKILL.md
4. Follows the loaded skill's instructions

---

## Environment Configuration

### .env.example

```env
# ─── Jira Cloud ───────────────────────────────
JIRA_BASE_URL=https://yourcompany.atlassian.net
JIRA_EMAIL=your-email@company.com
JIRA_API_TOKEN=your-jira-api-token
JIRA_AC_SOURCE=description
JIRA_AC_PATTERN=^\s*[-*]\s*\[?[x ]?\]?\s*(.+)$

# ─── WasteHero Staging ───────────────────────
BASE_URL=https://app-staging.wastehero.io
TEST_USER_EMAIL=test-user@example.com
TEST_USER_PASSWORD=test-password

# ─── Project Paths ────────────────────────────
PROJECT_ROOT=C:/Users/yahya/Desktop/Cypress
STORAGE_STATE_PATH=.auth/user.json
PAGE_OBJECTS_DIR=tests/page-objects
CONVENTIONS_FILE=AGENTS.md

# ─── Reports ──────────────────────────────────
AUDIT_REPORTS_DIR=audit-reports
GITHUB_PAGES_REPO=yourorg/qa-reports
```

### Environment Validation

The server validates required variables on startup:

```typescript
const REQUIRED_VARS = [
  'JIRA_BASE_URL',
  'JIRA_EMAIL',
  'JIRA_API_TOKEN',
  'BASE_URL',
  'TEST_USER_EMAIL',
  'TEST_USER_PASSWORD',
];

for (const varName of REQUIRED_VARS) {
  if (!process.env[varName]) {
    console.error(`Missing required env var: ${varName}`);
    process.exit(1);
  }
}
```

---

## Reusable Existing Code

These files from the existing project can be reused by the MCP server:

| Existing File                            | Reuse In                       | How                                                  |
| ---------------------------------------- | ------------------------------ | ---------------------------------------------------- |
| `lib/reporters/error-classifier.ts`      | `get_failure_details` tool     | Import `classifyError()` directly                    |
| `lib/reporters/test-reporter.ts`         | `get_test_results` tool        | Import `loadPlaywrightResults()`, `processResults()` |
| `lib/types/test-results.ts`              | All tools                      | Import TypeScript interfaces                         |
| `lib/reporters/test-context-reporter.ts` | `run_tests` tool               | Used as Playwright reporter during execution         |
| `lib/helpers/auth.ts`                    | `inspect_page`, `refresh_auth` | Navigation helper functions                          |
| `tests/page-objects/*.ts`                | `list_page_objects` tool       | Parsed for method signatures                         |
| `AGENTS.md`                              | `read_conventions` tool        | Digested into compact convention summary             |
| `playwright.config.ts`                   | `run_tests` tool               | Used as-is for test execution config                 |

### Import Strategy

The MCP server imports from the existing project using relative paths:

```typescript
// In qa-agent-mcp/src/tools/get-failure-details.ts
import { classifyError } from '../../lib/reporters/error-classifier.js';
import type { ErrorClassification } from '../../lib/types/test-results.js';
```

Or via TypeScript path aliases (configured in the MCP server's tsconfig.json):

```json
{
  "compilerOptions": {
    "paths": {
      "@lib/*": ["../lib/*"],
      "@tests/*": ["../tests/*"]
    }
  }
}
```

---

## Build and Development

### package.json

```json
{
  "name": "qa-agent-mcp",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "start": "tsx src/server.ts",
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "lint": "eslint src/",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "latest",
    "zod": "^3.25.0",
    "dotenv": "^16.4.5"
  },
  "devDependencies": {
    "typescript": "^5.3.3",
    "tsx": "^4.21.0",
    "@types/node": "^20.0.0"
  }
}
```

### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "paths": {
      "@lib/*": ["../lib/*"],
      "@tests/*": ["../tests/*"]
    }
  },
  "include": ["src/"],
  "exclude": ["node_modules", "dist"]
}
```

---

## Deployment Architecture

**[Diagram 18: deployment]** — Deployment diagram showing the Developer Machine node
containing Claude Code, MCP Server, Playwright Browsers, .env credentials, skills, and
test files. External clouds: Jira Cloud (HTTPS REST API), WasteHero Staging (headless
browser), and GitHub (Pages + Repository). Note emphasizes all execution is local with
zero additional infrastructure cost. See [05-diagrams.puml](./05-diagrams.puml).

### Installation Flow

**[Diagram 19: installation-flow]** — Activity diagram showing the 5-minute installation
process: open Claude Code, type install command, Claude reads README, clones repo, runs
npm install, copies skills, registers MCP server in opencode.json, developer creates .env,
then verification step with success/debug branch. See [05-diagrams.puml](./05-diagrams.puml).
