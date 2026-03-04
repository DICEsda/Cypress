/**
 * Tool: list_page_objects
 * Scans the page-objects directory and extracts class metadata from each .ts file:
 * class name, async methods, and private readonly selectors.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import fs from 'node:fs/promises';
import path from 'node:path';
import { error, jsonResult } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';
import { cache } from '../utils/cache.js';

const log = createLogger('list_page_objects');
const CACHE_KEY = 'page_objects';

interface PageObjectInfo {
  fileName: string;
  className: string | null;
  methods: string[];
  selectors: string[];
  filePath: string;
}

/**
 * Parse a single page object file and extract its class name, methods, and selectors.
 */
export function parsePageObject(content: string, fileName: string): PageObjectInfo {
  // Extract class name: `export class FooPage`
  const classMatch = content.match(/export\s+class\s+(\w+)/);
  const className = classMatch ? classMatch[1] : null;

  // Extract async methods: `async methodName(`
  const methods: string[] = [];
  const methodRegex = /async\s+(\w+)\s*\(/g;
  let match: RegExpExecArray | null;
  while ((match = methodRegex.exec(content)) !== null) {
    const name = match[1];
    // Skip constructor
    if (name !== 'constructor') {
      methods.push(name);
    }
  }

  // Extract private readonly selectors: `private readonly name = 'selector'` or `= "selector"`
  const selectors: string[] = [];
  const selectorRegex = /private\s+readonly\s+(\w+)\s*=\s*['"`]([^'"`]+)['"`]/g;
  while ((match = selectorRegex.exec(content)) !== null) {
    selectors.push(match[1]);
  }

  return {
    fileName,
    className,
    methods,
    selectors,
    filePath: '', // filled by caller with the relative path
  };
}

export function registerListPageObjects(server: McpServer): void {
  server.registerTool(
    'list_page_objects',
    {
      title: 'List Page Objects',
      description:
        'Scans the page-objects directory for .ts files and extracts class names, async methods, and private readonly selectors from each. Useful for understanding available page abstractions before writing tests.',
      inputSchema: z.object({
        refresh: z
          .boolean()
          .optional()
          .describe('Set to true to bypass cache and re-scan the directory'),
      }),
    },
    async ({ refresh }) => {
      try {
        // Check cache
        if (!refresh) {
          const cached = cache.get(CACHE_KEY) as PageObjectInfo[] | undefined;
          if (cached) {
            log.debug('Returning cached page objects');
            return jsonResult(cached);
          }
        }

        const projectRoot = process.env.PROJECT_ROOT || process.cwd();
        const pageObjectsDir =
          process.env.PAGE_OBJECTS_DIR || path.join(projectRoot, 'tests', 'page-objects');

        log.info(`Scanning page objects in ${pageObjectsDir}`);

        let entries: string[];
        try {
          const dirContents = await fs.readdir(pageObjectsDir);
          entries = dirContents.filter((f) => f.endsWith('.ts'));
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          log.error(`Failed to read page-objects directory: ${msg}`);
          return error(`Cannot read page-objects directory at "${pageObjectsDir}": ${msg}`);
        }

        if (entries.length === 0) {
          log.warn('No .ts files found in page-objects directory');
          return jsonResult([]);
        }

        const results: PageObjectInfo[] = [];

        for (const fileName of entries) {
          const fullPath = path.join(pageObjectsDir, fileName);
          try {
            const content = await fs.readFile(fullPath, 'utf-8');
            const info = parsePageObject(content, fileName);
            // Store relative path from project root
            info.filePath = path.relative(projectRoot, fullPath);
            results.push(info);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            log.warn(`Skipping ${fileName}: ${msg}`);
          }
        }

        cache.set(CACHE_KEY, results);
        log.info(`Parsed ${results.length} page object files`);

        return jsonResult(results);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error: ${msg}`);
        return error(`list_page_objects failed: ${msg}`);
      }
    }
  );
}
