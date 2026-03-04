/**
 * Tool: refresh_auth
 * Re-authenticates against the staging application by driving the login form
 * with Playwright and saving the resulting storage state to disk.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import path from 'node:path';
import fs from 'node:fs/promises';
import { success, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';
import { cache } from '../utils/cache.js';

const log = createLogger('refresh_auth');

export function registerRefreshAuth(server: McpServer): void {
  server.registerTool(
    'refresh_auth',
    {
      title: 'Refresh Authentication',
      description:
        'Re-authenticates against the staging application by filling the login form (email + password) and saving the resulting session cookies/tokens as Playwright storage state. ' +
        'Call this when inspect_page reports AUTH_EXPIRED. No inputs required — credentials are read from environment variables.',
      inputSchema: z.object({}),
    },
    async () => {
      const baseUrl = process.env.BASE_URL;
      const email = process.env.TEST_USER_EMAIL;
      const password = process.env.TEST_USER_PASSWORD;
      const storagePath = process.env.STORAGE_STATE_PATH;
      const projectRoot = process.env.PROJECT_ROOT || process.cwd();

      // Validate required env vars
      if (!baseUrl) return error('BASE_URL environment variable is not set');
      if (!email) return error('TEST_USER_EMAIL environment variable is not set');
      if (!password) return error('TEST_USER_PASSWORD environment variable is not set');
      if (!storagePath) return error('STORAGE_STATE_PATH environment variable is not set');

      const resolvedStoragePath = path.isAbsolute(storagePath)
        ? storagePath
        : path.resolve(projectRoot, storagePath);

      log.info(`Refreshing auth against ${baseUrl}`);

      // Dynamic import — Playwright is a peer dependency
      const pw = await import('playwright');
      const browser = await pw.chromium.launch({ headless: true });

      try {
        const context = await browser.newContext();
        const page = await context.newPage();

        // Navigate to login page
        const loginUrl = `${baseUrl.replace(/\/+$/, '')}/login`;
        log.debug(`Navigating to ${loginUrl}`);
        await page.goto(loginUrl, { waitUntil: 'networkidle', timeout: 30_000 });

        // Fill login form
        log.debug('Filling login credentials');
        await page.locator('input[placeholder="Username"]').fill(email);
        await page.locator('input[placeholder="Password"]').fill(password);

        // Click login button
        log.debug('Clicking login button');
        await page.getByRole('button', { name: /log in/i }).click();

        // Wait for navigation to dashboard/app
        log.debug('Waiting for post-login navigation');
        await page.waitForURL(/dashboard|app/, { timeout: 30_000 });

        const finalUrl = page.url();
        log.info(`Login successful — landed on ${finalUrl}`);

        // Ensure the directory for storage state exists
        const storageDir = path.dirname(resolvedStoragePath);
        await fs.mkdir(storageDir, { recursive: true });

        // Save storage state
        await context.storageState({ path: resolvedStoragePath });
        log.info(`Storage state saved to ${resolvedStoragePath}`);

        // Invalidate any cached page inspections that might have AUTH_EXPIRED
        cache.clear();
        log.debug('Session cache cleared');

        return success(
          `Authentication refreshed successfully.\n` +
            `Logged in as: ${email}\n` +
            `Final URL: ${finalUrl}\n` +
            `Storage state saved to: ${resolvedStoragePath}`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Auth refresh failed: ${msg}`);
        return error(
          `refresh_auth failed: ${msg}\n\n` +
            'Possible causes:\n' +
            '- Incorrect TEST_USER_EMAIL or TEST_USER_PASSWORD\n' +
            '- BASE_URL is unreachable\n' +
            '- Login page DOM has changed (check selectors)\n' +
            '- Network timeout'
        );
      } finally {
        await browser.close();
        log.debug('Browser closed');
      }
    }
  );
}
