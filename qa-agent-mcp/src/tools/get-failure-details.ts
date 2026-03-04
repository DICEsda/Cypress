/**
 * Tool: get_failure_details
 * Reads a specific test's context file from disk, runs the error classifier,
 * and returns detailed failure analysis including classification, evidence,
 * failed requests, and console errors.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import fs from 'node:fs/promises';
import path from 'node:path';
import { jsonResult, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('get_failure_details');

export function registerGetFailureDetails(server: McpServer): void {
  server.registerTool(
    'get_failure_details',
    {
      title: 'Get Failure Details',
      description:
        'Loads a specific test context file by test ID, runs the error classifier against it, and returns detailed failure analysis including BACKEND/FRONTEND/INCONCLUSIVE classification, evidence, likely cause, failed network requests, and console errors.',
      inputSchema: z.object({
        testId: z
          .string()
          .describe('The test identifier (e.g. "FR-020-001") matching the context filename'),
        contextDir: z
          .string()
          .optional()
          .describe(
            'Path to the directory containing test context JSON files (default: test-results/contexts)'
          ),
      }),
    },
    async ({ testId, contextDir }) => {
      const projectRoot = process.env.PROJECT_ROOT || process.cwd();

      try {
        const resolvedContextDir = path.resolve(projectRoot, contextDir || 'test-results/contexts');
        const contextFilePath = path.join(resolvedContextDir, `${testId}.json`);

        log.info(`Loading context for test ${testId} from ${contextFilePath}`);

        // Read the context file
        let contextRaw: string;
        try {
          contextRaw = await fs.readFile(contextFilePath, 'utf-8');
        } catch (readErr) {
          const msg = readErr instanceof Error ? readErr.message : String(readErr);
          if ((readErr as NodeJS.ErrnoException).code === 'ENOENT') {
            log.warn(`Context file not found for ${testId}`);
            return error(
              `No context file found for test "${testId}" at "${contextFilePath}". ` +
                `Run the test first to generate context data:\n` +
                `  npx playwright test --grep "${testId}"`
            );
          }
          log.error(`Failed to read context file: ${msg}`);
          return error(`Cannot read context file for "${testId}": ${msg}`);
        }

        let context: {
          testId?: string;
          testTitle?: string;
          steps?: Array<{ description: string; isFailed?: boolean }>;
          consoleLogs?: Array<{ type: string; message: string; timestamp: number }>;
          networkRequests?: Array<{
            method: string;
            url: string;
            status: number;
            duration: number;
            timestamp: number;
          }>;
          errorStack?: string;
          domState?: string;
          [key: string]: unknown;
        };

        try {
          context = JSON.parse(contextRaw);
        } catch {
          log.error(`Invalid JSON in context file for ${testId}`);
          return error(`Context file for "${testId}" contains invalid JSON.`);
        }

        // Dynamically import the error classifier from the parent project
        const classifierPath = path.resolve(projectRoot, 'lib/reporters/error-classifier.ts');
        let classifierModule: {
          classifyError: (
            context: unknown,
            errorStack: string
          ) => {
            type: 'BACKEND' | 'FRONTEND' | 'INCONCLUSIVE';
            evidence: string[];
            likelyCause: string;
            failedRequests: Array<{
              method: string;
              url: string;
              status: number;
              duration: number;
            }>;
            consoleErrors: string[];
          } | null;
          formatClassification: (classification: unknown) => string;
        };

        try {
          classifierModule = await import(classifierPath);
        } catch (importErr) {
          const msg = importErr instanceof Error ? importErr.message : String(importErr);
          log.error(`Failed to import error-classifier: ${msg}`);
          return error(
            `Cannot import error-classifier from "${classifierPath}". ` +
              `Ensure the parent project is set up correctly and tsx/ts-node is available.\n${msg}`
          );
        }

        // Run the classifier
        const errorStack = context.errorStack || '';
        const classification = classifierModule.classifyError(context, errorStack);

        if (!classification) {
          log.info(`Test ${testId} has no classification (likely passed or no error data)`);
          return jsonResult({
            testId,
            classification: null,
            note: 'No error data found — the test may have passed or the context lacks error information.',
          });
        }

        // Format the classification for human-readable output
        const formatted = classifierModule.formatClassification(classification);

        const result = {
          testId,
          classification: classification.type,
          evidence: classification.evidence,
          likelyCause: classification.likelyCause,
          failedRequests: classification.failedRequests.map((req) => ({
            method: req.method,
            url: req.url,
            status: req.status,
            duration: req.duration,
          })),
          consoleErrors: classification.consoleErrors,
          formatted,
        };

        log.info(
          `Classified ${testId} as ${classification.type} with ${classification.evidence.length} evidence items`
        );

        return jsonResult(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error in get_failure_details: ${msg}`);
        return error(`get_failure_details failed: ${msg}`);
      }
    }
  );
}
