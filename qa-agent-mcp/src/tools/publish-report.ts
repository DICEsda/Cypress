/**
 * Tool: publish_report
 * PoC stub for publishing an audit report to GitHub Pages.
 * Currently returns a local file path — actual publishing is a post-PoC feature.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import { success } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('publish_report');

export function registerPublishReport(server: McpServer): void {
  server.registerTool(
    'publish_report',
    {
      title: 'Publish Report',
      description:
        'Publishes an audit report for external access. Currently a PoC stub that returns the local file path. GitHub Pages integration is planned for post-PoC.',
      inputSchema: z.object({
        reportDir: z
          .string()
          .describe('Relative path to the report directory (e.g. "audit-reports/FR-020")'),
      }),
    },
    async ({ reportDir }) => {
      log.info(`Publish requested for report directory: ${reportDir}`);
      log.info('GitHub Pages publishing is a post-PoC feature — returning local path');

      return success(
        `Report available locally at ${reportDir}/index.html\n` +
          'Note: GitHub Pages publishing is a post-PoC feature.'
      );
    }
  );
}
