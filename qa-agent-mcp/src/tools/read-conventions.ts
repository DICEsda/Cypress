/**
 * Tool: read_conventions
 * Reads and parses the project AGENTS.md (or custom conventions file)
 * to extract coding standards, selector hierarchy, naming conventions, etc.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import fs from 'node:fs/promises';
import path from 'node:path';
import { success, error, jsonResult } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';
import { cache } from '../utils/cache.js';

const log = createLogger('read_conventions');
const CACHE_KEY = 'conventions';

interface ConventionSection {
  title: string;
  content: string;
}

interface Conventions {
  selectors: ConventionSection | null;
  testPatterns: ConventionSection | null;
  namingConventions: ConventionSection | null;
  importOrder: ConventionSection | null;
  fileNaming: ConventionSection | null;
  allSections: ConventionSection[];
}

/**
 * Extract convention sections from the AGENTS.md content.
 * Searches for known markdown headings and captures their content.
 */
export function extractConventions(content: string): Conventions {
  const allSections: ConventionSection[] = [];

  // Match all ### headings and capture until next heading of same or higher level
  const sectionRegex = /^(#{1,3})\s+(.+)$/gm;
  const matches: { level: number; title: string; start: number }[] = [];

  let match: RegExpExecArray | null;
  while ((match = sectionRegex.exec(content)) !== null) {
    matches.push({
      level: match[1].length,
      title: match[2].trim(),
      start: match.index + match[0].length,
    });
  }

  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const end =
      i + 1 < matches.length
        ? matches[i + 1].start - matches[i + 1].title.length - matches[i + 1].level - 2
        : content.length;
    const sectionContent = content.slice(current.start, end).trim();
    allSections.push({ title: current.title, content: sectionContent });
  }

  function findSection(...keywords: string[]): ConventionSection | null {
    for (const keyword of keywords) {
      const lower = keyword.toLowerCase();
      const found = allSections.find((s) => s.title.toLowerCase().includes(lower));
      if (found) return found;
    }
    return null;
  }

  return {
    selectors: findSection('selectors', 'selector'),
    testPatterns: findSection('test structure', 'test organization', 'aaa', 'arrange-act-assert'),
    namingConventions: findSection('naming conventions', 'naming'),
    importOrder: findSection('import organization', 'import order', 'imports'),
    fileNaming: findSection('file naming', 'file naming conventions'),
    allSections,
  };
}

export function registerReadConventions(server: McpServer): void {
  server.registerTool(
    'read_conventions',
    {
      title: 'Read Project Conventions',
      description:
        'Reads and parses the project conventions file (AGENTS.md) to extract coding standards including selector hierarchy, test patterns (AAA), naming conventions, import order, and file naming rules. Results are cached for the session.',
      inputSchema: z.object({
        refresh: z
          .boolean()
          .optional()
          .describe('Set to true to bypass cache and re-read the file'),
      }),
    },
    async ({ refresh }) => {
      try {
        // Check cache first
        if (!refresh) {
          const cached = cache.get(CACHE_KEY) as Conventions | undefined;
          if (cached) {
            log.debug('Returning cached conventions');
            return jsonResult(cached);
          }
        }

        const projectRoot = process.env.PROJECT_ROOT || process.cwd();
        const fileName = process.env.CONVENTIONS_FILE || 'AGENTS.md';
        const filePath = path.resolve(projectRoot, fileName);

        log.info(`Reading conventions from ${filePath}`);

        let content: string;
        try {
          content = await fs.readFile(filePath, 'utf-8');
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          log.error(`Failed to read conventions file: ${msg}`);
          return error(`Cannot read conventions file at "${filePath}": ${msg}`);
        }

        const conventions = extractConventions(content);
        cache.set(CACHE_KEY, conventions);
        log.info(`Parsed ${conventions.allSections.length} sections from conventions file`);

        return jsonResult(conventions);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error: ${msg}`);
        return error(`read_conventions failed: ${msg}`);
      }
    }
  );
}
