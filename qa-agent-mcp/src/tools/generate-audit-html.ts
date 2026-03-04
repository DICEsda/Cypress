/**
 * Tool: generate_audit_html
 * Generates a self-contained HTML audit report for a given ticket,
 * including coverage matrix, test results, and key metrics.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import fs from 'node:fs/promises';
import path from 'node:path';
import { success, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('generate_audit_html');

interface CoverageItem {
  id: string;
  text: string;
  status: string;
  testFile?: string;
  testResult?: string;
}

interface TestResults {
  total: number;
  passed: number;
  failed: number;
  duration: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusColor(status: string): string {
  const lower = status.toLowerCase();
  if (lower === 'pass' || lower === 'passed') return '#00e676';
  if (lower === 'fail' || lower === 'failed') return '#e94560';
  return '#ffc107'; // gap / unknown / pending
}

function statusBadge(status: string): string {
  const color = statusColor(status);
  const label = escapeHtml(status.toUpperCase());
  return `<span style="background:${color}20;color:${color};padding:2px 8px;border-radius:4px;font-weight:600;font-size:0.85em;">${label}</span>`;
}

function buildHtml(
  ticketId: string,
  testResults: TestResults,
  coverageMap: CoverageItem[]
): string {
  const timestamp = new Date().toISOString();

  // Compute metrics
  const coveredCount = coverageMap.filter((c) => {
    const s = c.status.toLowerCase();
    return s === 'pass' || s === 'passed' || s === 'fail' || s === 'failed';
  }).length;
  const coveragePct =
    coverageMap.length > 0 ? Math.round((coveredCount / coverageMap.length) * 100) : 0;
  const passRate =
    testResults.total > 0 ? Math.round((testResults.passed / testResults.total) * 100) : 0;

  // Coverage matrix rows
  const coverageRows = coverageMap
    .map(
      (item) => `
        <tr>
          <td style="font-weight:600;">${escapeHtml(item.id)}</td>
          <td>${escapeHtml(item.text)}</td>
          <td style="font-size:0.85em;opacity:0.8;">${item.testFile ? escapeHtml(item.testFile) : '<span style="color:#ffc107;">—</span>'}</td>
          <td style="text-align:center;">${statusBadge(item.status)}</td>
        </tr>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Audit Report — ${escapeHtml(ticketId)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background: #1a1a2e;
      color: #eee;
      line-height: 1.6;
      padding: 2rem 1rem;
    }
    .container { max-width: 900px; margin: 0 auto; }
    header {
      border-bottom: 2px solid #e94560;
      padding-bottom: 1rem;
      margin-bottom: 2rem;
    }
    header h1 {
      font-size: 1.8rem;
      color: #e94560;
    }
    header .meta {
      font-size: 0.85rem;
      opacity: 0.7;
      margin-top: 0.25rem;
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .card {
      background: #16213e;
      border-radius: 8px;
      padding: 1.25rem;
      text-align: center;
      border: 1px solid #0f3460;
    }
    .card .value {
      font-size: 2rem;
      font-weight: 700;
      color: #e94560;
    }
    .card .label {
      font-size: 0.85rem;
      opacity: 0.7;
      margin-top: 0.25rem;
    }
    h2 {
      font-size: 1.3rem;
      margin-bottom: 0.75rem;
      color: #e94560;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
      font-size: 0.9rem;
    }
    thead th {
      background: #16213e;
      text-align: left;
      padding: 0.6rem 0.75rem;
      border-bottom: 2px solid #0f3460;
      font-weight: 600;
    }
    tbody td {
      padding: 0.5rem 0.75rem;
      border-bottom: 1px solid #0f3460;
    }
    tbody tr:hover { background: #16213e88; }
    .summary-table td:first-child { font-weight: 600; }
    .pass-text { color: #00e676; }
    .fail-text { color: #e94560; }
    footer {
      text-align: center;
      font-size: 0.75rem;
      opacity: 0.5;
      margin-top: 2rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Audit Report: ${escapeHtml(ticketId)}</h1>
      <div class="meta">Generated ${escapeHtml(timestamp)}</div>
    </header>

    <section class="metrics">
      <div class="card">
        <div class="value">${coveragePct}%</div>
        <div class="label">Coverage</div>
      </div>
      <div class="card">
        <div class="value">${passRate}%</div>
        <div class="label">Pass Rate</div>
      </div>
      <div class="card">
        <div class="value">${testResults.total}</div>
        <div class="label">Total Tests</div>
      </div>
      <div class="card">
        <div class="value">${escapeHtml(testResults.duration)}</div>
        <div class="label">Duration</div>
      </div>
    </section>

    <h2>Coverage Matrix</h2>
    <table>
      <thead>
        <tr>
          <th style="width:10%;">AC</th>
          <th style="width:40%;">Criterion</th>
          <th style="width:30%;">Test File</th>
          <th style="width:20%;text-align:center;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${coverageRows}
      </tbody>
    </table>

    <h2>Test Results Summary</h2>
    <table class="summary-table">
      <thead>
        <tr>
          <th>Metric</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="pass-text">Passed</td>
          <td class="pass-text">${testResults.passed}</td>
        </tr>
        <tr>
          <td class="fail-text">Failed</td>
          <td class="fail-text">${testResults.failed}</td>
        </tr>
        <tr>
          <td>Total</td>
          <td>${testResults.total}</td>
        </tr>
        <tr>
          <td>Duration</td>
          <td>${escapeHtml(testResults.duration)}</td>
        </tr>
      </tbody>
    </table>

    <footer>QA Agent MCP — Audit Report</footer>
  </div>
</body>
</html>`;
}

export function registerGenerateAuditHtml(server: McpServer): void {
  server.registerTool(
    'generate_audit_html',
    {
      title: 'Generate Audit HTML Report',
      description:
        'Generates a self-contained HTML audit report for a ticket with coverage matrix, test results, and key metrics. Writes the report to the audit-reports directory.',
      inputSchema: z.object({
        ticketId: z.string().describe('The ticket/FR identifier (e.g. "FR-020")'),
        testResults: z
          .object({
            total: z.number().describe('Total number of tests'),
            passed: z.number().describe('Number of passed tests'),
            failed: z.number().describe('Number of failed tests'),
            duration: z.string().describe('Human-readable duration (e.g. "1m 23s")'),
          })
          .describe('Aggregated test execution results'),
        coverageMap: z
          .array(
            z.object({
              id: z.string().describe('Acceptance criterion ID (e.g. "AC-1")'),
              text: z.string().describe('Criterion description text'),
              status: z.string().describe('Coverage status: "pass", "fail", or "gap"'),
              testFile: z
                .string()
                .optional()
                .describe('Relative path to the test file covering this criterion'),
              testResult: z.string().optional().describe('Result detail for this criterion'),
            })
          )
          .describe('Mapping of acceptance criteria to test coverage'),
      }),
    },
    async ({ ticketId, testResults, coverageMap }) => {
      try {
        const projectRoot = process.env.PROJECT_ROOT || process.cwd();
        const auditDir = process.env.AUDIT_REPORTS_DIR || 'audit-reports';
        const reportsDir = path.resolve(projectRoot, auditDir, ticketId);

        log.info(`Generating audit HTML report for ${ticketId} in ${reportsDir}`);

        // Ensure directory exists
        await fs.mkdir(reportsDir, { recursive: true });

        const html = buildHtml(ticketId, testResults, coverageMap);
        const outputPath = path.join(reportsDir, 'index.html');
        await fs.writeFile(outputPath, html, 'utf-8');

        const relativePath = path.relative(projectRoot, outputPath);

        // Compute metrics for response
        const coveredCount = coverageMap.filter((c) => {
          const s = c.status.toLowerCase();
          return s === 'pass' || s === 'passed' || s === 'fail' || s === 'failed';
        }).length;
        const coveragePct =
          coverageMap.length > 0 ? Math.round((coveredCount / coverageMap.length) * 100) : 0;
        const passRate =
          testResults.total > 0 ? Math.round((testResults.passed / testResults.total) * 100) : 0;

        log.info(
          `Report written to ${relativePath} (coverage: ${coveragePct}%, passRate: ${passRate}%)`
        );

        return success(
          `Audit report generated: ${relativePath}\n` +
            `Coverage: ${coveragePct}% | Pass Rate: ${passRate}%`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Failed to generate audit report: ${msg}`);
        return error(`generate_audit_html failed: ${msg}`);
      }
    }
  );
}
