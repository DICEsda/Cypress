/**
 * Test Reporter Plugin (Playwright version)
 * Processes Playwright JSON results and test contexts to generate Google Sheets report
 *
 * Migrated from cypress/plugins/test-reporter.ts
 * Key change: reads single Playwright JSON report instead of multiple Mochawesome files.
 */

import * as fs from 'fs';
import * as path from 'path';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const dayjs = require('dayjs');
import type { TestResult, TestStep, SavedTestContext } from '../types/test-results';
import { classifyError, formatClassification } from './error-classifier';

// =========================================================================
// Playwright JSON Report Types (inline — matches actual output structure)
// =========================================================================

interface PwJsonSpec {
  title: string;
  ok: boolean;
  tests: Array<{
    projectName: string;
    status: 'expected' | 'unexpected' | 'flaky' | 'skipped';
    results: Array<{
      status: 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';
      duration: number;
      errors: Array<{ message: string; stack?: string }>;
      steps: Array<{ title: string; duration: number; error?: { message: string } }>;
      attachments: Array<{ name: string; contentType: string; path?: string; body?: string }>;
      retry: number;
    }>;
  }>;
}

interface PwJsonSuite {
  title: string;
  file: string;
  specs: PwJsonSpec[];
  suites: PwJsonSuite[];
}

interface PwJsonReport {
  config: Record<string, unknown>;
  suites: PwJsonSuite[];
  stats: {
    startTime: string;
    duration: number;
    expected: number;
    unexpected: number;
    flaky: number;
    skipped: number;
  };
}

// =========================================================================
// Load Playwright JSON Results
// =========================================================================

/**
 * Load the Playwright JSON report file.
 * Unlike Mochawesome (which produces many JSON files in a directory),
 * Playwright outputs a single file (e.g. test-results/json/results.json).
 */
export function loadPlaywrightResults(reportPath: string): PwJsonReport | null {
  if (!fs.existsSync(reportPath)) {
    console.warn(`Playwright report not found: ${reportPath}`);
    return null;
  }
  try {
    const content = fs.readFileSync(reportPath, 'utf-8');
    return JSON.parse(content) as PwJsonReport;
  } catch (error) {
    console.warn(`Failed to parse Playwright report:`, error);
    return null;
  }
}

// =========================================================================
// Load Test Contexts
// =========================================================================

/**
 * Load all test context JSON files.
 * Returns two maps:
 *  - byId: keyed by the file name (e.g. "FR-020-015")
 *  - byTitle: keyed by the testTitle stored inside the JSON
 * The second map is used as a fallback when the ID-based lookup fails
 * (e.g. for multi-test single-file specs).
 */
export interface TestContextMaps {
  byId: Map<string, SavedTestContext>;
  byTitle: Map<string, SavedTestContext>;
}

export function loadTestContexts(contextDir: string): TestContextMaps {
  const byId = new Map<string, SavedTestContext>();
  const byTitle = new Map<string, SavedTestContext>();

  if (!fs.existsSync(contextDir)) {
    console.warn(`Context directory not found: ${contextDir}`);
    return { byId, byTitle };
  }

  const files = fs.readdirSync(contextDir).filter((f) => f.endsWith('.json'));

  for (const file of files) {
    try {
      const content = fs.readFileSync(path.join(contextDir, file), 'utf-8');
      const ctx = JSON.parse(content) as SavedTestContext;
      const id = path.basename(file, '.json');
      byId.set(id, ctx);

      // Also index by test title for fallback matching
      if (ctx.testTitle) {
        byTitle.set(ctx.testTitle, ctx);
      }
    } catch (error) {
      console.warn(`Failed to parse context ${file}:`, error);
    }
  }

  return { byId, byTitle };
}

// =========================================================================
// Flatten Suites
// =========================================================================

interface FlatTest {
  spec: PwJsonSpec;
  suite: PwJsonSuite;
  lastResult: PwJsonSpec['tests'][0]['results'][0] | undefined;
}

function flattenSuites(suites: PwJsonSuite[]): FlatTest[] {
  const results: FlatTest[] = [];

  function recurse(suite: PwJsonSuite): void {
    for (const spec of suite.specs) {
      // Get the last test run result (after retries)
      const testRun = spec.tests[0];
      const lastResult = testRun?.results[testRun.results.length - 1];
      results.push({ spec, suite, lastResult });
    }
    for (const child of suite.suites) {
      // Propagate file path to child suites if missing
      if (!child.file && suite.file) {
        child.file = suite.file;
      }
      recurse(child);
    }
  }

  for (const suite of suites) {
    recurse(suite);
  }

  return results;
}

// =========================================================================
// Extract Test Identifiers
// =========================================================================

/**
 * Extract test ID from file path or title.
 * Supports several naming conventions:
 *   - FR-020-001 in file path
 *   - [FR020-TC-015] in title
 *   - PD-042 prefix
 *   - FR-XXX only (+ hash)
 *   - Basename fallback
 */
export function extractTestId(filePath: string, title: string): string {
  // Strategy 1: File path FR-020-001 (Playwright uses .spec.ts)
  const fileMatch = filePath.match(/FR-(\d+)-(\d+)/);
  if (fileMatch) return `FR-${fileMatch[1]}-${fileMatch[2]}`;

  // Strategy 2: Title [FR020-TC-015]
  const titleMatch = title.match(/\[FR(\d+)-TC-(\d+)\]/);
  if (titleMatch) {
    return `FR-${titleMatch[1].padStart(3, '0')}-${titleMatch[2].padStart(3, '0')}`;
  }

  // Strategy 3: PD-042 from file path
  const pdMatch = filePath.match(/PD-(\d+)/);
  if (pdMatch) {
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
      hash = ((hash << 5) - hash + title.charCodeAt(i)) | 0;
    }
    return `PD-${pdMatch[1]}-${Math.abs(hash).toString(36).substring(0, 6)}`;
  }

  // Strategy 4: FR-XXX only + hash
  const frOnlyMatch = filePath.match(/FR-(\d+)/);
  if (frOnlyMatch) {
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
      hash = ((hash << 5) - hash + title.charCodeAt(i)) | 0;
    }
    return `FR-${frOnlyMatch[1]}-${Math.abs(hash).toString(36).substring(0, 6)}`;
  }

  // Strategy 5: Basename + hash
  const baseName = path.basename(filePath, '.spec.ts');
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = ((hash << 5) - hash + title.charCodeAt(i)) | 0;
  }
  return `${baseName}-${Math.abs(hash).toString(36).substring(0, 6)}`;
}

/**
 * Extract FR/PD number from test ID
 */
export function extractFrNumber(testId: string): string {
  const frMatch = testId.match(/FR-(\d+)/);
  if (frMatch) return `FR-${frMatch[1]}`;

  const pdMatch = testId.match(/PD-(\d+)/);
  if (pdMatch) return `PD-${pdMatch[1]}`;

  return 'FR-UNKNOWN';
}

/**
 * Extract the test number portion after FR-XXX- or PD-XXX-
 */
export function extractTestNumber(testId: string): string {
  const match = testId.match(/(?:FR|PD)-\d+-(.+)/);
  return match ? match[1] : '000';
}

// =========================================================================
// Build Steps
// =========================================================================

/**
 * Merge manual and auto-generated steps.
 *
 * Rules:
 *  - If a manual step and an auto step occur within 200ms and describe a similar
 *    action (same selector or overlapping description), keep only the manual step.
 *  - Deduplicate consecutive identical descriptions.
 *  - Always keep the failed-step sentinel.
 */
function mergeSteps(raw: TestStep[]): TestStep[] {
  if (raw.length === 0) return [];

  const result: TestStep[] = [];
  let i = 0;

  while (i < raw.length) {
    const current = raw[i];

    // Always keep failed sentinel
    if (current.isFailed) {
      result.push(current);
      i++;
      continue;
    }

    // If this is a manual step, look ahead for nearby auto steps to suppress
    if (current.source === 'manual') {
      result.push(current);
      // Skip auto steps within 200ms that overlap
      let j = i + 1;
      while (j < raw.length && raw[j].source === 'auto' && !raw[j].isFailed) {
        const timeDiff = raw[j].timestamp - current.timestamp;
        if (timeDiff >= 0 && timeDiff < 200) {
          // Suppress this auto step -- the manual one covers it
          j++;
        } else {
          break;
        }
      }
      i = j;
      continue;
    }

    // If this is an auto step, check if a manual step follows within 200ms
    if (current.source === 'auto') {
      const next = raw[i + 1];
      if (
        next &&
        next.source === 'manual' &&
        !next.isFailed &&
        next.timestamp - current.timestamp >= 0 &&
        next.timestamp - current.timestamp < 200
      ) {
        // Skip this auto step, the manual one coming next is better
        i++;
        continue;
      }

      // Deduplicate consecutive identical auto steps
      if (result.length > 0 && result[result.length - 1].description === current.description) {
        i++;
        continue;
      }

      result.push(current);
      i++;
      continue;
    }

    result.push(current);
    i++;
  }

  return result;
}

/**
 * Build formatted steps string from Playwright result and optional context.
 * Prefers context steps (from custom reporter), falls back to Playwright steps.
 */
function buildSteps(
  result: NonNullable<FlatTest['lastResult']>,
  context: SavedTestContext | undefined
): string {
  // Prefer context steps (from custom reporter) with full merge logic
  if (context && context.steps.length > 0) {
    const merged = mergeSteps(context.steps);
    return merged
      .map((step, i) => {
        const num = i + 1;
        const prefix = step.isFailed ? '❌ FAILED: ' : '';
        return `${num}. ${prefix}${step.description}`;
      })
      .join('\n');
  }

  // Fall back to Playwright step data
  if (result.steps.length > 0) {
    return result.steps
      .map((s, i) => {
        const prefix = s.error ? '❌ FAILED: ' : '';
        return `${i + 1}. ${prefix}${s.title}`;
      })
      .join('\n');
  }

  return 'No steps recorded';
}

// =========================================================================
// Process Results
// =========================================================================

/**
 * Process Playwright JSON report + contexts into TestResult array
 */
export function processResults(
  report: PwJsonReport | null,
  contexts: TestContextMaps,
  artifactBaseUrl?: string
): TestResult[] {
  if (!report) return [];

  const results: TestResult[] = [];
  const allTests = flattenSuites(report.suites);

  for (const testInfo of allTests) {
    const { spec, suite, lastResult } = testInfo;
    if (!lastResult) continue;

    // Extract test ID from file path or title
    const testId = extractTestId(suite.file, spec.title);
    const frNumber = extractFrNumber(testId);
    const testNumber = extractTestNumber(testId);

    // Find matching context: try by ID first, then fall back to title-based lookup
    const context = contexts.byId.get(testId) || contexts.byTitle.get(spec.title) || undefined;

    // Build steps
    const stepsToReproduce = buildSteps(lastResult, context);

    // Determine status
    const status: 'PASSED' | 'FAILED' = lastResult.status === 'passed' ? 'PASSED' : 'FAILED';

    // Format console logs
    let consoleLogs = '';
    if (context?.consoleLogs && context.consoleLogs.length > 0) {
      consoleLogs = context.consoleLogs
        .slice(-20) // Last 20 logs
        .map((log) => `[${log.type.toUpperCase()}] ${log.message}`)
        .join('\n');
    }

    // Format network requests
    let networkRequests = '';
    if (context?.networkRequests && context.networkRequests.length > 0) {
      networkRequests = context.networkRequests
        .slice(-15) // Last 15 requests
        .map((req) => {
          const statusIcon = req.status >= 400 ? '❌' : '✅';
          return `${statusIcon} ${req.method} ${req.url} → ${req.status} (${req.duration}ms)`;
        })
        .join('\n');
    }

    // Error stack
    const errorStack = lastResult.errors.map((e) => e.stack || e.message).join('\n');

    // Error classification (only for failed tests)
    let errorClassification = '';
    if (status === 'FAILED' && errorStack) {
      const classification = classifyError(context, errorStack);
      errorClassification = formatClassification(classification);
    }

    // DOM state at failure
    const domStateAtFailure = context?.domState || '';

    // Screenshots and videos
    const screenshotUrl = artifactBaseUrl ? `${artifactBaseUrl} (View artifacts)` : '';
    const videoUrl = artifactBaseUrl ? `${artifactBaseUrl} (View artifacts)` : '';

    // Environment info
    const environment = process.env.GITHUB_ACTIONS ? 'GitHub Actions' : 'Local';
    const browser = process.env.BROWSER || 'Chromium';
    const viewport = '1280x720';

    const result: TestResult = {
      testId,
      frNumber,
      testNumber,
      description: spec.title,
      status,
      duration: lastResult.duration,
      retryCount: lastResult.retry || 0,
      timestamp: dayjs(report.stats.startTime).format('YYYY-MM-DD HH:mm:ss'),
      stepsToReproduce,
      screenshotUrl,
      videoUrl,
      consoleLogs,
      networkRequests,
      errorStack,
      errorClassification,
      domStateAtFailure,
      environment,
      browser,
      viewport,
    };

    results.push(result);
  }

  // Sort by test ID
  results.sort((a, b) => a.testId.localeCompare(b.testId));

  return results;
}

// =========================================================================
// Group By FR
// =========================================================================

/**
 * Group results by FR number
 */
export function groupByFr(results: TestResult[]): Map<string, TestResult[]> {
  const grouped = new Map<string, TestResult[]>();

  for (const result of results) {
    const key = result.frNumber || 'Other';
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)!.push(result);
  }

  return grouped;
}
