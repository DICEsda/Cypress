/**
 * Tool: inspect_page
 * Launches a headless browser, navigates to a page, and extracts interactive
 * elements, forms, and tables via the accessibility tree and DOM evaluation.
 * Detects auth expiry and advises the caller to use refresh_auth.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import path from 'node:path';
import { jsonResult, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';
import { cache } from '../utils/cache.js';
import { inspectPage, type PageInspection } from '../utils/playwright-inspector.js';

const log = createLogger('inspect_page');

export function registerInspectPage(server: McpServer): void {
  server.registerTool(
    'inspect_page',
    {
      title: 'Inspect Page',
      description:
        'Launches headless Chromium, navigates to the given URL/path (with stored auth), and extracts interactive elements (with ranked Playwright selectors), forms, and tables from the page. Detects auth expiry. Results are cached; set refresh=true to bypass.',
      inputSchema: z.object({
        pagePath: z
          .string()
          .describe(
            'Full URL or path to inspect (e.g. "https://app-staging.wastehero.io/dashboard" or "/customers")'
          ),
        refresh: z
          .boolean()
          .optional()
          .describe('Set to true to bypass cache and re-inspect the page'),
      }),
    },
    async ({ pagePath, refresh }) => {
      try {
        const cacheKey = `page:${pagePath}`;

        // Check cache first
        if (!refresh) {
          const cached = cache.get(cacheKey) as PageInspection | undefined;
          if (cached) {
            // Even cached results might have been AUTH_EXPIRED — re-check
            if (cached.title === 'AUTH_EXPIRED') {
              log.debug('Returning cached AUTH_EXPIRED result');
              return error(
                'Authentication has expired. The page redirected to the login screen. ' +
                  'Please call the refresh_auth tool first, then retry inspect_page with refresh=true.'
              );
            }
            log.debug(`Returning cached inspection for ${pagePath}`);
            return jsonResult(cached);
          }
        }

        // Resolve storage state path
        let storageStatePath: string | undefined;
        const storagePath = process.env.STORAGE_STATE_PATH;
        if (storagePath) {
          const projectRoot = process.env.PROJECT_ROOT || process.cwd();
          storageStatePath = path.isAbsolute(storagePath)
            ? storagePath
            : path.resolve(projectRoot, storagePath);
          log.debug(`Storage state path: ${storageStatePath}`);
        }

        // Resolve pagePath to a full URL if it's a relative path
        let fullUrl = pagePath;
        if (!pagePath.startsWith('http://') && !pagePath.startsWith('https://')) {
          const baseUrl = process.env.BASE_URL;
          if (baseUrl) {
            const base = baseUrl.replace(/\/+$/, '');
            const pathPart = pagePath.startsWith('/') ? pagePath : `/${pagePath}`;
            fullUrl = `${base}${pathPart}`;
          } else {
            return error(
              'pagePath is a relative path but BASE_URL environment variable is not set. ' +
                'Provide a full URL or set BASE_URL.'
            );
          }
        }

        log.info(`Inspecting page: ${fullUrl}`);
        const result = await inspectPage(fullUrl, storageStatePath);

        // Detect auth expiry
        if (result.title === 'AUTH_EXPIRED') {
          // Cache the expired result so repeated calls don't re-launch the browser
          cache.set(cacheKey, result);
          return error(
            'Authentication has expired. The page redirected to the login screen. ' +
              'Please call the refresh_auth tool first, then retry inspect_page with refresh=true.'
          );
        }

        // Cache successful result
        cache.set(cacheKey, result);

        return jsonResult(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Inspection failed: ${msg}`);
        return error(`inspect_page failed: ${msg}`);
      }
    }
  );
}
