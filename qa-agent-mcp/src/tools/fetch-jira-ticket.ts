/**
 * Tool: fetch_jira_ticket
 * Fetches a Jira ticket via REST API v3, extracts acceptance criteria,
 * and returns structured ticket data. Results are cached per session.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import { jsonResult, error } from '../utils/responses.js';
import { createLogger } from '../utils/logger.js';
import { cache } from '../utils/cache.js';
import { sanitizeTicketId } from '../utils/sanitizer.js';
import { ToolError, ExternalServiceError } from '../utils/errors.js';
import { fetchJiraTicket, type JiraTicket } from '../utils/jira-client.js';

const log = createLogger('fetch_jira_ticket');

export function registerFetchJiraTicket(server: McpServer): void {
  server.registerTool(
    'fetch_jira_ticket',
    {
      title: 'Fetch Jira Ticket',
      description:
        'Fetches a Jira ticket by ID (e.g. FR-020) via REST API v3. Returns the ticket summary, description (plain text), status, labels, linked tickets, and parsed acceptance criteria (AC-1, AC-2, ...). Results are cached for the session; set refresh=true to bypass the cache.',
      inputSchema: z.object({
        ticketId: z.string().describe('Jira ticket ID in PROJ-123 format (e.g. FR-020, PD-042)'),
        refresh: z
          .boolean()
          .optional()
          .describe('Set to true to bypass cache and re-fetch from Jira'),
      }),
    },
    async ({ ticketId, refresh }) => {
      try {
        // Validate ticket ID format
        let sanitizedId: string;
        try {
          sanitizedId = sanitizeTicketId(ticketId);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          log.warn(`Invalid ticket ID "${ticketId}": ${msg}`);
          return error(msg);
        }

        const cacheKey = `jira:${sanitizedId}`;

        // Check cache first
        if (!refresh) {
          const cached = cache.get(cacheKey) as JiraTicket | undefined;
          if (cached) {
            log.debug(`Returning cached ticket ${sanitizedId}`);
            return jsonResult(cached);
          }
        }

        // Fetch from Jira
        const ticket = await fetchJiraTicket(sanitizedId);

        // Cache the result
        cache.set(cacheKey, ticket);

        return jsonResult(ticket);
      } catch (err) {
        if (err instanceof ExternalServiceError) {
          log.error(err.message);
          return err.toToolResult();
        }
        if (err instanceof ToolError) {
          log.error(err.message);
          return err.toToolResult();
        }

        const msg = err instanceof Error ? err.message : String(err);
        log.error(`Unexpected error: ${msg}`);
        return error(`fetch_jira_ticket failed: ${msg}`);
      }
    }
  );
}
