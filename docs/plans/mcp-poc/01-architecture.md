# QA Agent MCP Server — Agentic Architecture (Proof of Concept)

**Goal:** Build a multi-agent QA system where six specialized agents — orchestrated through Claude Code's skill system — automate test generation, execution, and reporting for the WasteHero staging application.

**Architecture:** Hub-and-spoke multi-agent system.
An Orchestrator Agent dispatches work to five specialist agents (Analysis, Inspector, Generator, Executor, Reporter), each defined as a Claude Code skill backed by dedicated MCP tools. The MCP server provides deterministic tooling; Claude provides intelligence.

**Everything runs locally.** There is no cloud hosting, no remote server, no container to deploy. The MCP server is a local Node.js process that Claude Code spawns as a child process on the developer's machine. Communication happens over stdio (stdin/stdout pipes). The server lives for the duration of the Claude Code session and dies when the session ends. The only outbound network calls are made by the tools themselves — `fetch_jira_ticket` calls Jira Cloud over HTTPS, and `inspect_page` launches a local headless Playwright browser. Cost: $0 additional infrastructure.

---

## Table of Contents

1. [Design Philosophy](#design-philosophy)
2. [Agentic Layers](#agentic-layers)
3. [Architecture Diagrams](#architecture-diagrams)
4. [Technology Stack](#technology-stack)
5. [Agent Specifications](#agent-specifications)
6. [Communication Protocol](#communication-protocol)
7. [Scenario Walkthroughs](#scenario-walkthroughs)
8. [PoC Scope](#poc-scope)
9. [Out of Scope (Deferred)](#out-of-scope-deferred)

---

## Design Philosophy

The v1 design positioned the MCP server as a passive tool provider — Claude called tools one at a time, reasoning about each step. This v2 PoC evolves that into a **multi-agent architecture** with three core principles:

| Principle                         | Description                                                                                                                                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Separation of Concerns**        | Each agent owns one domain. The Analysis Agent never writes code. The Generator Agent never runs tests. Clean boundaries.                                                              |
| **Workflow-Driven Orchestration** | The Orchestrator Agent follows predefined workflows (pipelines) for common tasks, dispatching agents in the right order with the right inputs.                                         |
| **Skill-as-Agent**                | Each agent is a Claude Code skill (SKILL.md) with specific instructions, constraints, and tool permissions. Claude Code's Task tool dispatches them as independent sub-agent sessions. |

### Why Multi-Agent?

```
Single-Agent (v1)                    Multi-Agent (v2)
─────────────────                    ─────────────────
Claude sees everything               Each agent sees only its domain
One massive context window            Fresh context per agent
Conventions + Jira + DOM +            Analysis agent: just Jira
code + results all mixed              Generator agent: just code
together                              Executor agent: just results

Risk: context confusion               Benefit: focused, reliable
Risk: lost instructions                Benefit: each skill is specific
```

---

## Agentic Layers

The system is organized into four layers, from user-facing to infrastructure:

```
┌──────────────────────────────────────────────────────────┐
│  LAYER 1: Conversation Layer                              │
│  User ↔ Claude Code main session                          │
│  Loads: qa-orchestrator skill                             │
│  Responsibility: Interpret intent, select workflow,       │
│  present results, handle user decisions                    │
└────────────────────────┬─────────────────────────────────┘
                         │ dispatches via Task tool
┌────────────────────────▼─────────────────────────────────┐
│  LAYER 2: Agent Layer                                     │
│  5 specialist agents, each a Claude Code sub-agent        │
│  session with its own skill loaded                        │
│                                                           │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐              │
│  │ Analysis  │ │ Inspector │ │ Generator │              │
│  │ Agent     │ │ Agent     │ │ Agent     │              │
│  └───────────┘ └───────────┘ └───────────┘              │
│  ┌───────────┐ ┌───────────┐                             │
│  │ Executor  │ │ Reporter  │                             │
│  │ Agent     │ │ Agent     │                             │
│  └───────────┘ └───────────┘                             │
└────────────────────────┬─────────────────────────────────┘
                         │ calls MCP tools
┌────────────────────────▼─────────────────────────────────┐
│  LAYER 3: Tool Layer (MCP Server)                         │
│  TypeScript MCP server providing deterministic tools      │
│  Connected via stdio transport                            │
│                                                           │
│  Tools: fetch_jira_ticket, inspect_page,                  │
│  list_page_objects, read_conventions, write_test_file,    │
│  validate_typescript, run_tests, get_test_results,        │
│  get_failure_details, get_coverage_map,                   │
│  generate_audit_html, publish_report, refresh_auth        │
└────────────────────────┬─────────────────────────────────┘
                         │ interacts with
┌────────────────────────▼─────────────────────────────────┐
│  LAYER 4: Infrastructure Layer                            │
│  External services and runtime environment                │
│                                                           │
│  ┌──────────────┐ ┌────────────────┐ ┌───────────────┐  │
│  │ Jira Cloud   │ │ WasteHero      │ │ GitHub Pages  │  │
│  │ REST API     │ │ Staging App    │ │ (Reports)     │  │
│  └──────────────┘ └────────────────┘ └───────────────┘  │
│  ┌──────────────┐ ┌────────────────┐                     │
│  │ Playwright   │ │ TypeScript     │                     │
│  │ Runtime      │ │ Compiler       │                     │
│  └──────────────┘ └────────────────┘                     │
└──────────────────────────────────────────────────────────┘
```

---

### Agent Architecture

**[Diagram 2: agent-layer-detail]** — Hub-and-spoke view of the Orchestrator Agent
at center, dispatching to 5 specialist agents. Each agent box shows its domain,
permitted MCP tools, expected input, and output. Arrows numbered 1-5 show the
sequential dispatch order for the Full Test Generation Pipeline workflow.

---

## Technology Stack

| Category              | Technology                | Version | Purpose                             |
| --------------------- | ------------------------- | ------- | ----------------------------------- |
| **Runtime**           | Node.js                   | 18+     | Server execution environment        |
| **Language**          | TypeScript                | ^5.3.3  | Type-safe tool implementations      |
| **MCP Framework**     | @modelcontextprotocol/sdk | latest  | MCP server + tool registration      |
| **Schema Validation** | Zod (v4)                  | latest  | Tool input/output validation        |
| **Test Framework**    | Playwright                | ^1.58.2 | Page inspection + test execution    |
| **Issue Tracking**    | Jira Cloud REST API       | v3      | Fetch tickets + acceptance criteria |
| **Agent System**      | Claude Code Skills        | —       | Agent definitions (SKILL.md files)  |
| **Agent Dispatch**    | Claude Code Task tool     | —       | Sub-agent session management        |
| **Report Hosting**    | GitHub Pages              | —       | Static HTML audit report hosting    |

### Dependency Graph

**[Diagram 3: tech-stack]** — Dependency graph showing how the MCP server's entry
point connects to core dependencies (@modelcontextprotocol/sdk, Zod, dotenv), tool
implementations (Jira Client, Playwright Inspector, FS/Process tools, HTML Renderer),
the Claude Code ecosystem (skills directory, opencode.json, Task tool), external
services (Jira Cloud, WasteHero Staging, GitHub Pages), and reused existing project
assets (error-classifier.ts, test-reporter.ts, type definitions, page objects, AGENTS.md).

---

## Agent Specifications

> Full agent specifications are in [02-agent-specifications.md](./02-agent-specifications.md)

### Summary Table

| Agent            | Skill Name      | Tools                                                              | Model Fit         | Input                  | Output                           |
| ---------------- | --------------- | ------------------------------------------------------------------ | ----------------- | ---------------------- | -------------------------------- |
| **Orchestrator** | qa-orchestrator | (none — dispatches only)                                           | Main session      | User request           | Final result to user             |
| **Analysis**     | qa-analysis     | fetch_jira_ticket, read_conventions                                | Lightweight       | Ticket ID              | Parsed ACs + conventions         |
| **Inspector**    | qa-inspector    | inspect_page, list_page_objects, refresh_auth                      | Lightweight       | Page path              | DOM structure + selectors + POMs |
| **Generator**    | qa-generator    | write_test_file, validate_typescript, read_conventions             | Powerful (Sonnet) | ACs + page data + POMs | .spec.ts files                   |
| **Executor**     | qa-executor     | run_tests, get_test_results, get_failure_details, get_coverage_map | Lightweight       | Test targets           | Results + classifications        |
| **Reporter**     | qa-reporter     | generate_audit_html, publish_report                                | Lightweight       | Results + ACs          | HTML report + URL                |

---

## Communication Protocol

### Hub-and-Spoke Data Flow

The Orchestrator Agent is the central hub. It passes data between agents explicitly — agents never communicate directly.

```
Orchestrator dispatches Analysis Agent
  → receives: { acceptanceCriteria[], conventions }

Orchestrator dispatches Inspector Agent
  → passes: page path from Jira ticket
  → receives: { elements[], pageObjects[], selectors }

Orchestrator dispatches Generator Agent
  → passes: ACs + page data + POMs + conventions (all from previous agents)
  → receives: { generatedFiles[], validationResults, coverageMap }

Orchestrator dispatches Executor Agent
  → passes: generated file paths
  → receives: { passed, failed, skipped, failures[], coverageMap }

Orchestrator dispatches Reporter Agent
  → passes: test results + ACs + coverage data
  → receives: { reportPath, reportUrl, summary }
```

### Agent Context Contract

Each agent receives a **context object** as part of its Task tool prompt. The orchestrator constructs this from previous agent outputs:

```typescript
// What the Orchestrator builds and passes to each agent
interface AnalysisContext {
  ticketId: string;
}

interface InspectorContext {
  pagePath: string;
  acceptanceCriteria: string[]; // from Analysis Agent
}

interface GeneratorContext {
  acceptanceCriteria: AcceptanceCriterion[]; // from Analysis
  pageStructure: PageStructure; // from Inspector
  pageObjects: PageObjectSummary[]; // from Inspector
  conventions: ConventionsSummary; // from Analysis
}

interface ExecutorContext {
  testFiles: string[]; // from Generator
  ticketId: string;
}

interface ReporterContext {
  testResults: TestResultsSummary; // from Executor
  acceptanceCriteria: AcceptanceCriterion[]; // from Analysis
  coverageMap: CoverageEntry[]; // from Executor
  ticketId: string;
}
```

---

## Scenario Walkthroughs

> Full sequence diagrams for all scenarios are in [03-sequence-diagrams.md](./03-sequence-diagrams.md)

### Supported Workflows

| #   | Workflow                          | Trigger                               | Agents Involved                | Duration |
| --- | --------------------------------- | ------------------------------------- | ------------------------------ | -------- |
| 1   | **Full Test Generation Pipeline** | "Generate tests for PD-043"           | All 6 agents                   | ~15 min  |
| 2   | **Execute and Report**            | "Run tests for FR-020 and report"     | Executor → Reporter            | ~5 min   |
| 3   | **Inspect and Analyze**           | "What's on the customers page?"       | Inspector only                 | ~2 min   |
| 4   | **Fix Failing Tests**             | "Why are FR-020 tests failing?"       | Executor → Analysis            | ~5 min   |
| 5   | **Coverage Audit**                | "Generate coverage report for PD-042" | Analysis → Executor → Reporter | ~8 min   |

---

## PoC Scope

### In Scope (Phase 1)

- [ ] MCP server with 13 tools registered via @modelcontextprotocol/sdk
- [ ] 6 SKILL.md files (one per agent)
- [ ] Workflow 1: Full Test Generation Pipeline (end-to-end demo)
- [ ] Workflow 2: Execute and Report
- [ ] opencode.json registration for the MCP server
- [ ] Token-optimized tool responses (summary mode by default)
- [ ] Structured error handling for all tools
- [ ] .env configuration for Jira credentials

### Out of Scope (Deferred to Post-PoC)

- Rate limiting / throttling
- Selector stability scoring
- Concurrent usage handling (file locking)
- Degraded/offline mode
- Slack notifications
- Auto-filing Jira bugs
- Google Sheets/Drive integration (already exists separately)
- Multi-role testing (multiple storageState files)
