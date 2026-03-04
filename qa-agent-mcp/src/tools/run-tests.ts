/**
 * Tool: run_tests
 * Spawns Playwright test runner and returns structured results with stats and failures.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { jsonResult, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';

const execFileAsync = promisify(execFile);
const log = createLogger('run_tests');

const FIVE_MINUTES = 5 * 60 * 1000;
const TEN_MB = 10 * 1024 * 1024;

interface FailureInfo {
  title: string;
  file: string;
  status: string;
  error: string;
  duration: number;
}

interface RunResult {
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  duration: number;
  failures: FailureInfo[];
}

/**
 * Recursively walk Playwright JSON suites to collect failure details.
 */
function collectFailures(
  suites: Array<{
    title?: string;
    file?: string;
    specs?: Array<{
      title: string;
      tests: Array<{
        status: string;
        results: Array<{
          status: string;
          duration: number;
          errors: Array<{ message: string; stack?: string }>;
        }>;
      }>;
    }>;
    suites?: unknown[];
  }>,
  parentFile: string
): FailureInfo[] {
  const failures: FailureInfo[] = [];

  for (const suite of suites) {
    const file = suite.file || parentFile;

    if (suite.specs) {
      for (const spec of suite.specs) {
        for (const test of spec.tests) {
          if (test.status === 'unexpected') {
            const lastResult = test.results[test.results.length - 1];
            const errorText =
              lastResult?.errors
                ?.map((e: { message: string; stack?: string }) => e.stack || e.message)
                .join('\n') || '';

            failures.push({
              title: spec.title,
              file,
              status: lastResult?.status || 'failed',
              error: errorText.substring(0, 500),
              duration: lastResult?.duration || 0,
            });
          }
        }
      }
    }

    if (suite.suites && Array.isArray(suite.suites)) {
      failures.push(...collectFailures(suite.suites as typeof suites, file));
    }
  }

  return failures;
}

/**
 * Attempt to parse Playwright JSON output from stdout.
 * Returns null if parsing fails.
 */
function parsePlaywrightJson(stdout: string): RunResult | null {
  try {
    // Playwright JSON reporter writes the entire report to stdout.
    // There may be non-JSON lines before/after, so find the JSON object.
    const jsonStart = stdout.indexOf('{');
    const jsonEnd = stdout.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) return null;

    const jsonStr = stdout.substring(jsonStart, jsonEnd + 1);
    const report = JSON.parse(jsonStr);

    const stats = report.stats || {};
    const expected: number = stats.expected || 0;
    const unexpected: number = stats.unexpected || 0;
    const flaky: number = stats.flaky || 0;
    const skipped: number = stats.skipped || 0;
    const total = expected + unexpected + flaky + skipped;
    const duration: number = stats.duration || 0;

    const failures = collectFailures(report.suites || [], '');

    return {
      total,
      passed: expected,
      failed: unexpected,
      flaky,
      skipped,
      duration,
      failures,
    };
  } catch (err) {
    log.warn(
      `Failed to parse Playwright JSON output: ${err instanceof Error ? err.message : String(err)}`
    );
    return null;
  }
}

export function registerRunTests(server: McpServer): void {
  server.registerTool(
    'run_tests',
    {
      title: 'Run Playwright Tests',
      description:
        'Spawns the Playwright test runner against specified files/directories and returns structured results including pass/fail stats and failure details. Uses JSON reporter for machine-parseable output.',
      inputSchema: z.object({
        targets: z
          .array(z.string())
          .describe(
            'Test files or directories to run (e.g. ["tests/authentication/"] or ["tests/FR-020/FR-020-001.spec.ts"])'
          ),
        project: z
          .enum(['chromium', 'firefox', 'edge'])
          .optional()
          .describe('Browser project to run tests in'),
        headed: z.boolean().optional().describe('Run tests with a visible browser window'),
        grep: z.string().optional().describe('Filter tests by title pattern (regex)'),
      }),
    },
    async ({ targets, project, headed, grep }) => {
      const projectRoot = process.env.PROJECT_ROOT || process.cwd();

      try {
        // Build command arguments
        const args: string[] = ['playwright', 'test'];

        // Add target files/directories
        for (const target of targets) {
          args.push(target);
        }

        // Always use JSON reporter for parseable output
        args.push('--reporter', 'json');

        if (project) {
          args.push('--project', project);
        }

        if (headed) {
          args.push('--headed');
        }

        if (grep) {
          args.push('--grep', grep);
        }

        log.info(`Running: npx ${args.join(' ')} in ${projectRoot}`);

        let stdout = '';
        let stderr = '';

        try {
          const result = await execFileAsync('npx', args, {
            cwd: projectRoot,
            timeout: FIVE_MINUTES,
            maxBuffer: TEN_MB,
            shell: true,
          });
          stdout = result.stdout;
          stderr = result.stderr;
        } catch (execErr: unknown) {
          // Playwright exits with non-zero when tests fail — this is expected.
          // We still want to parse the JSON output from stdout.
          const err = execErr as {
            stdout?: string;
            stderr?: string;
            code?: number;
            message?: string;
          };
          stdout = err.stdout || '';
          stderr = err.stderr || '';

          // If there's no stdout at all, it's a real execution failure
          if (!stdout) {
            const msg = err.message || 'Unknown execution error';
            log.error(`Playwright execution failed with no output: ${msg}`);
            return error(
              `Playwright failed to run:\n${msg}\n\nStderr:\n${stderr.substring(0, 1000)}`
            );
          }

          log.info(`Playwright exited with code ${err.code} (expected for test failures)`);
        }

        // Parse the JSON output
        const parsed = parsePlaywrightJson(stdout);

        if (!parsed) {
          log.warn('Could not parse Playwright JSON output');
          return error(
            `Playwright ran but JSON output could not be parsed.\n\nStdout (first 2000 chars):\n${stdout.substring(0, 2000)}\n\nStderr (first 1000 chars):\n${stderr.substring(0, 1000)}`
          );
        }

        log.info(
          `Tests complete: ${parsed.total} total, ${parsed.passed} passed, ${parsed.failed} failed, ${parsed.flaky} flaky, ${parsed.skipped} skipped`
        );

        return jsonResult(parsed);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error in run_tests: ${msg}`);
        return error(`run_tests failed: ${msg}`);
      }
    }
  );
}
