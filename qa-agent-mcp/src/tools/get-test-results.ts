/**
 * Tool: get_test_results
 * Loads Playwright JSON results and test contexts from disk, processes them
 * via the parent project's test-reporter, and returns a structured summary
 * grouped by functional requirement.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import path from 'node:path';
import { jsonResult, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('get_test_results');

export function registerGetTestResults(server: McpServer): void {
  server.registerTool(
    'get_test_results',
    {
      title: 'Get Test Results Summary',
      description:
        'Loads the Playwright JSON report and test context files from disk, processes them through the error classifier, and returns a structured summary grouped by functional requirement (FR). Includes pass/fail counts, durations, and error classification types.',
      inputSchema: z.object({
        reportPath: z
          .string()
          .optional()
          .describe('Path to the Playwright JSON report file (default: test-results/results.json)'),
        contextDir: z
          .string()
          .optional()
          .describe(
            'Path to the directory containing test context JSON files (default: test-results/contexts)'
          ),
      }),
    },
    async ({ reportPath, contextDir }) => {
      const projectRoot = process.env.PROJECT_ROOT || process.cwd();

      try {
        const resolvedReportPath = path.resolve(
          projectRoot,
          reportPath || 'test-results/results.json'
        );
        const resolvedContextDir = path.resolve(projectRoot, contextDir || 'test-results/contexts');

        log.info(`Loading report from ${resolvedReportPath}`);
        log.info(`Loading contexts from ${resolvedContextDir}`);

        // Dynamically import the test-reporter from the parent project
        // This avoids bundling issues and allows the MCP server to use the
        // same processing logic as the main project.
        const reporterPath = path.resolve(projectRoot, 'lib/reporters/test-reporter.ts');
        let reporterModule: {
          loadPlaywrightResults: (reportPath: string) => unknown;
          loadTestContexts: (contextDir: string) => unknown;
          processResults: (
            report: unknown,
            contexts: unknown,
            artifactBaseUrl?: string
          ) => unknown[];
          groupByFr: (results: unknown[]) => Map<string, unknown[]>;
        };

        try {
          reporterModule = await import(reporterPath);
        } catch (importErr) {
          const msg = importErr instanceof Error ? importErr.message : String(importErr);
          log.error(`Failed to import test-reporter: ${msg}`);
          return error(
            `Cannot import test-reporter from "${reporterPath}". ` +
              `Ensure the parent project is set up correctly and tsx/ts-node is available.\n${msg}`
          );
        }

        // Load the Playwright JSON report
        const report = reporterModule.loadPlaywrightResults(resolvedReportPath);
        if (!report) {
          return error(
            `No Playwright report found at "${resolvedReportPath}". ` +
              `Run tests first with: npx playwright test --reporter json`
          );
        }

        // Load test context files
        const contexts = reporterModule.loadTestContexts(resolvedContextDir);

        // Process results (merges report data with context data + error classification)
        const results = reporterModule.processResults(report, contexts) as Array<{
          testId: string;
          frNumber: string;
          description: string;
          status: 'PASSED' | 'FAILED';
          duration: number;
          errorClassification: string;
        }>;

        // Group by functional requirement
        const grouped = reporterModule.groupByFr(results);

        // Build compact summary
        const totalTests = results.length;
        const passed = results.filter((r) => r.status === 'PASSED').length;
        const failed = results.filter((r) => r.status === 'FAILED').length;
        const skipped = totalTests - passed - failed;

        // Build group summaries
        const groups: Array<{
          fr: string;
          total: number;
          passed: number;
          failed: number;
        }> = [];

        for (const [fr, frResults] of grouped) {
          const typedResults = frResults as Array<{ status: string }>;
          groups.push({
            fr,
            total: typedResults.length,
            passed: typedResults.filter((r) => r.status === 'PASSED').length,
            failed: typedResults.filter((r) => r.status === 'FAILED').length,
          });
        }

        // Sort groups by FR number
        groups.sort((a, b) => a.fr.localeCompare(b.fr));

        // Build compact result entries
        const compactResults = results.map((r) => {
          // Extract just the classification type from the formatted string
          // The first line of errorClassification is the type (BACKEND/FRONTEND/INCONCLUSIVE)
          const classificationType = r.errorClassification
            ? r.errorClassification.split('\n')[0]?.trim() || null
            : null;

          return {
            testId: r.testId,
            description: r.description,
            status: r.status,
            duration: r.duration,
            errorClassification: classificationType,
          };
        });

        const summary = {
          totalTests,
          passed,
          failed,
          skipped,
          groups,
          results: compactResults,
        };

        log.info(
          `Processed ${totalTests} test results: ${passed} passed, ${failed} failed, ${skipped} skipped across ${groups.length} FR groups`
        );

        return jsonResult(summary);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error in get_test_results: ${msg}`);
        return error(`get_test_results failed: ${msg}`);
      }
    }
  );
}
