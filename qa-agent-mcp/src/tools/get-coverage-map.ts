/**
 * Tool: get_coverage_map
 * Maps acceptance criteria to test files and reports coverage gaps.
 * Reads all .spec.ts files in the given test directory and checks
 * whether each acceptance criterion is referenced.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import fs from 'node:fs/promises';
import { Dirent } from 'node:fs';
import path from 'node:path';
import { error, jsonResult } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';
import {
  mapCoverage,
  type AcceptanceCriterion,
  type TestFileContent,
  type CoverageEntry,
} from '../utils/coverage-mapper.js';

const log = createLogger('get_coverage_map');

/**
 * Recursively collect all .spec.ts files from a directory.
 */
async function collectSpecFiles(dir: string): Promise<string[]> {
  const results: string[] = [];

  let entries: Dirent[];
  try {
    entries = (await fs.readdir(dir, { withFileTypes: true })) as unknown as Dirent[];
  } catch {
    return results;
  }

  for (const entry of entries) {
    const name = String(entry.name);
    const fullPath = path.join(dir, name);
    if (entry.isDirectory()) {
      const nested = await collectSpecFiles(fullPath);
      results.push(...nested);
    } else if (entry.isFile() && name.endsWith('.spec.ts')) {
      results.push(fullPath);
    }
  }

  return results;
}

export function registerGetCoverageMap(server: McpServer): void {
  server.registerTool(
    'get_coverage_map',
    {
      title: 'Get Coverage Map',
      description:
        'Maps acceptance criteria to existing test files by searching for AC IDs and text in .spec.ts files. Returns coverage percentage, gap list, and per-criterion status.',
      inputSchema: z.object({
        criteria: z
          .array(
            z.object({
              id: z.string().describe('Unique acceptance criterion ID (e.g. "AC-001")'),
              text: z.string().describe('Description text of the acceptance criterion'),
            })
          )
          .describe('Array of acceptance criteria to check coverage for'),
        testDir: z
          .string()
          .describe('Relative path to the test directory to scan (e.g. "tests/authentication")'),
      }),
    },
    async ({ criteria, testDir }) => {
      try {
        if (criteria.length === 0) {
          return error('No acceptance criteria provided.');
        }

        const projectRoot = process.env.PROJECT_ROOT || process.cwd();
        const resolvedDir = path.resolve(projectRoot, testDir);

        // Verify the directory is within the project
        if (!resolvedDir.startsWith(path.resolve(projectRoot))) {
          return error(`Test directory "${testDir}" resolves outside the project root.`);
        }

        log.info(`Mapping coverage for ${criteria.length} criteria in ${resolvedDir}`);

        // Collect all .spec.ts files
        const specPaths = await collectSpecFiles(resolvedDir);
        if (specPaths.length === 0) {
          log.warn(`No .spec.ts files found in ${resolvedDir}`);

          const allGaps: CoverageEntry[] = criteria.map((ac) => ({
            id: ac.id,
            text: ac.text,
            status: 'gap' as const,
          }));

          return jsonResult({
            coveragePercent: 0,
            covered: 0,
            total: criteria.length,
            gaps: allGaps.map((g) => g.id),
            entries: allGaps,
          });
        }

        // Read all test file contents
        const testFiles: TestFileContent[] = [];
        for (const specPath of specPaths) {
          try {
            const content = await fs.readFile(specPath, 'utf-8');
            testFiles.push({
              path: path.relative(projectRoot, specPath),
              content,
            });
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            log.warn(`Skipping unreadable file ${specPath}: ${msg}`);
          }
        }

        // Map coverage
        const entries = mapCoverage(criteria as AcceptanceCriterion[], testFiles);

        const covered = entries.filter((e: CoverageEntry) => e.status === 'covered').length;
        const total = entries.length;
        const gaps = entries
          .filter((e: CoverageEntry) => e.status === 'gap')
          .map((e: CoverageEntry) => e.id);
        const coveragePercent = total > 0 ? Math.round((covered / total) * 100) : 0;

        log.info(`Coverage: ${coveragePercent}% (${covered}/${total}), ${gaps.length} gap(s)`);

        return jsonResult({
          coveragePercent,
          covered,
          total,
          gaps,
          entries,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error: ${msg}`);
        return error(`get_coverage_map failed: ${msg}`);
      }
    }
  );
}
