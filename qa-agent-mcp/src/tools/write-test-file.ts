/**
 * Tool: write_test_file
 * Safely writes a .spec.ts test file within the tests/ directory.
 * Enforces path constraints to prevent writing outside the project.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import fs from 'node:fs/promises';
import path from 'node:path';
import { success, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';
import { sanitizePath } from '../utils/sanitizer.js';

const log = createLogger('write_test_file');

interface ValidateResult {
  valid: boolean;
  reason?: string;
  resolvedPath?: string;
}

/**
 * Validate a write request for a test file.
 * Checks the path starts with tests/, ends with .spec.ts, and resolves within project root.
 */
export function validateWriteRequest(filePath: string, projectRoot: string): ValidateResult {
  // Normalize separators for consistent checking
  const normalized = filePath.replace(/\\/g, '/');

  // Must start with tests/
  if (!normalized.startsWith('tests/')) {
    return {
      valid: false,
      reason: `File path must start with "tests/". Got: "${normalized}"`,
    };
  }

  // Must end with .spec.ts
  if (!normalized.endsWith('.spec.ts')) {
    return {
      valid: false,
      reason: `File path must end with ".spec.ts". Got: "${normalized}"`,
    };
  }

  // Check for path traversal via sanitizePath (throws on traversal)
  let resolvedPath: string;
  try {
    resolvedPath = sanitizePath(filePath, projectRoot);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { valid: false, reason: msg };
  }

  return { valid: true, resolvedPath };
}

export function registerWriteTestFile(server: McpServer): void {
  server.registerTool(
    'write_test_file',
    {
      title: 'Write Test File',
      description:
        'Writes a Playwright .spec.ts test file to the tests/ directory. Validates that the path is safe (no traversal), starts with tests/, ends with .spec.ts, and creates parent directories as needed.',
      inputSchema: z.object({
        filePath: z
          .string()
          .describe('Relative file path starting with "tests/" and ending with ".spec.ts"'),
        content: z.string().describe('Full TypeScript content of the test file'),
        overwrite: z
          .boolean()
          .optional()
          .describe('Allow overwriting an existing file. Defaults to false for safety.'),
      }),
    },
    async ({ filePath, content, overwrite }) => {
      try {
        const projectRoot = process.env.PROJECT_ROOT || process.cwd();

        // Validate the write request
        const validation = validateWriteRequest(filePath, projectRoot);
        if (!validation.valid) {
          log.warn(`Validation failed for "${filePath}": ${validation.reason}`);
          return error(`Invalid file path: ${validation.reason}`);
        }

        const resolvedPath = validation.resolvedPath!;

        // Check if file exists and overwrite is not allowed
        if (!overwrite) {
          try {
            await fs.access(resolvedPath);
            log.warn(`File already exists and overwrite=false: ${resolvedPath}`);
            return error(`File already exists at "${filePath}". Set overwrite=true to replace it.`);
          } catch {
            // File does not exist — good, proceed
          }
        }

        // Create parent directories
        const parentDir = path.dirname(resolvedPath);
        await fs.mkdir(parentDir, { recursive: true });

        // Write the file
        await fs.writeFile(resolvedPath, content, 'utf-8');

        const lineCount = content.split('\n').length;
        const charCount = content.length;

        log.info(`Wrote test file: ${filePath} (${lineCount} lines, ${charCount} chars)`);

        return success(
          [
            `Test file written successfully.`,
            `  Path: ${filePath}`,
            `  Resolved: ${resolvedPath}`,
            `  Lines: ${lineCount}`,
            `  Characters: ${charCount}`,
          ].join('\n')
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Failed to write test file: ${msg}`);
        return error(`write_test_file failed: ${msg}`);
      }
    }
  );
}
