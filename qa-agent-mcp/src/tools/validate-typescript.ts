/**
 * Tool: validate_typescript
 * Runs the TypeScript compiler in --noEmit mode against specified files
 * and parses diagnostic output into structured error objects.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { error, jsonResult } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';

const execFileAsync = promisify(execFile);
const log = createLogger('validate_typescript');

const TSC_TIMEOUT_MS = 30_000;

interface TscError {
  file: string;
  line: number;
  column: number;
  code: string;
  message: string;
}

interface TscResult {
  valid: boolean;
  errorCount: number;
  errors: TscError[];
}

/**
 * Parse tsc --pretty false output into structured errors.
 * Expected format: `file(line,col): error TSXXXX: message`
 */
export function parseTscOutput(output: string, exitCode: number): TscResult {
  if (exitCode === 0 && output.trim() === '') {
    return { valid: true, errorCount: 0, errors: [] };
  }

  const errors: TscError[] = [];
  // Match lines like: src/foo.ts(10,5): error TS2322: Type ... is not assignable ...
  const errorRegex = /^(.+?)\((\d+),(\d+)\):\s+error\s+(TS\d+):\s+(.+)$/gm;

  let match: RegExpExecArray | null;
  while ((match = errorRegex.exec(output)) !== null) {
    errors.push({
      file: match[1],
      line: parseInt(match[2], 10),
      column: parseInt(match[3], 10),
      code: match[4],
      message: match[5].trim(),
    });
  }

  return {
    valid: errors.length === 0 && exitCode === 0,
    errorCount: errors.length,
    errors,
  };
}

export function registerValidateTypescript(server: McpServer): void {
  server.registerTool(
    'validate_typescript',
    {
      title: 'Validate TypeScript',
      description:
        'Runs the TypeScript compiler (tsc --noEmit) against specified files and returns structured diagnostic errors. Useful for checking test files compile correctly before running them.',
      inputSchema: z.object({
        files: z
          .array(z.string())
          .describe(
            'Array of relative file paths to type-check (e.g. ["tests/auth/FR-001-login.spec.ts"])'
          ),
      }),
    },
    async ({ files }) => {
      try {
        if (files.length === 0) {
          return error('No files provided. Pass at least one file path to validate.');
        }

        const projectRoot = process.env.PROJECT_ROOT || process.cwd();

        const args = ['tsc', '--noEmit', '--pretty', 'false', ...files];

        log.info(`Running tsc on ${files.length} file(s)`);

        let stdout = '';
        let stderr = '';
        let exitCode = 0;

        try {
          const result = await execFileAsync('npx', args, {
            cwd: projectRoot,
            timeout: TSC_TIMEOUT_MS,
            shell: true,
          });
          stdout = result.stdout;
          stderr = result.stderr;
        } catch (execErr) {
          // tsc returns exit code 1 on type errors — that's expected
          const err = execErr as {
            stdout?: string;
            stderr?: string;
            code?: number | string;
            killed?: boolean;
          };

          if (err.killed) {
            log.error('tsc process timed out');
            return error(
              `TypeScript validation timed out after ${TSC_TIMEOUT_MS / 1000}s. The files may be too large or have circular dependencies.`
            );
          }

          stdout = err.stdout ?? '';
          stderr = err.stderr ?? '';
          exitCode = typeof err.code === 'number' ? err.code : 1;
        }

        // tsc writes diagnostics to stdout
        const combined = [stdout, stderr].filter(Boolean).join('\n');
        const result = parseTscOutput(combined, exitCode);

        log.info(
          `Validation complete: ${result.valid ? 'PASS' : 'FAIL'} (${result.errorCount} error(s))`
        );

        return jsonResult(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error: ${msg}`);
        return error(`validate_typescript failed: ${msg}`);
      }
    }
  );
}
