/**
 * Jira Cloud REST API client.
 * Uses native fetch (Node 18+). No external HTTP libraries.
 * Handles Atlassian Document Format (ADF) by recursively flattening to plain text.
 */

import { createLogger } from '../utils/logger.js';
import { ExternalServiceError } from '../utils/errors.js';
import type { AcceptanceCriterion } from '../utils/coverage-mapper.js';

const log = createLogger('jira-client');

// ── Types ─────────────────────────────────────────────────────────────────────

export interface JiraTicket {
  id: string;
  key: string;
  summary: string;
  description: string;
  status: string;
  labels: string[];
  linkedTickets: string[];
  acceptanceCriteria: AcceptanceCriterion[];
}

/** Minimal shape of an ADF node from Atlassian Document Format */
interface AdfNode {
  type: string;
  text?: string;
  content?: AdfNode[];
  attrs?: Record<string, unknown>;
}

/** Shape of the Jira REST API v3 issue response (fields we care about) */
interface JiraApiIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    description: AdfNode | string | null;
    status: { name: string };
    labels: string[];
    issuelinks?: Array<{
      outwardIssue?: { key: string };
      inwardIssue?: { key: string };
    }>;
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Build the Jira REST API v3 URL for fetching an issue.
 */
export function buildJiraUrl(baseUrl: string, ticketId: string): string {
  // Strip trailing slash from base URL
  const base = baseUrl.replace(/\/+$/, '');
  return `${base}/rest/api/3/issue/${encodeURIComponent(ticketId)}`;
}

/**
 * Recursively flatten an Atlassian Document Format (ADF) node tree to plain text.
 * Preserves line breaks between block-level nodes for subsequent parsing.
 */
function flattenAdf(node: AdfNode | null | undefined): string {
  if (!node) return '';

  // Leaf text node
  if (node.text) return node.text;

  // No children — nothing to flatten
  if (!node.content || node.content.length === 0) return '';

  const childTexts = node.content.map((child) => flattenAdf(child));

  // Block-level types get newlines between them
  const blockTypes = new Set([
    'paragraph',
    'heading',
    'bulletList',
    'orderedList',
    'listItem',
    'blockquote',
    'codeBlock',
    'table',
    'tableRow',
    'tableCell',
    'tableHeader',
    'mediaSingle',
    'rule',
  ]);

  if (blockTypes.has(node.type)) {
    // For list items, prefix with "- " to preserve bullet structure
    if (node.type === 'listItem') {
      return `- ${childTexts.join('')}`;
    }
    return childTexts.join('\n');
  }

  return childTexts.join('');
}

/**
 * Parse acceptance criteria from a plain-text description.
 *
 * Recognises:
 *   - Bullet lines:    `- some text` or `* some text`
 *   - Checkbox lines:  `- [x] done item` or `- [ ] pending item`
 *
 * Each matched line is assigned a sequential ID: AC-1, AC-2, ...
 *
 * @param description  Plain-text (already flattened from ADF)
 * @param pattern      Optional custom regex. Must have a single capture group for the text.
 */
export function parseAcceptanceCriteria(
  description: string,
  pattern?: RegExp
): AcceptanceCriterion[] {
  if (!description) return [];

  const regex = pattern ?? /^\s*[-*]\s*\[?[x ]?\]?\s*(.+)$/;
  const checkboxChecked = /^\s*[-*]\s*\[x\]/i;

  const criteria: AcceptanceCriterion[] = [];
  const lines = description.split('\n');

  for (const line of lines) {
    const match = regex.exec(line);
    if (match && match[1]) {
      const text = match[1].trim();
      if (text.length === 0) continue;

      criteria.push({
        id: `AC-${criteria.length + 1}`,
        text,
        checked: checkboxChecked.test(line),
      });
    }
  }

  return criteria;
}

/**
 * Fetch a Jira ticket via REST API v3.
 *
 * Required environment variables:
 *   JIRA_BASE_URL   – e.g. https://yourcompany.atlassian.net
 *   JIRA_EMAIL       – Atlassian account email
 *   JIRA_API_TOKEN   – Atlassian API token
 *
 * Optional:
 *   JIRA_AC_PATTERN  – Custom regex pattern for acceptance criteria parsing
 */
export async function fetchJiraTicket(ticketId: string): Promise<JiraTicket> {
  const baseUrl = process.env.JIRA_BASE_URL;
  const email = process.env.JIRA_EMAIL;
  const apiToken = process.env.JIRA_API_TOKEN;

  if (!baseUrl)
    throw new ExternalServiceError(
      'fetch_jira_ticket',
      'Jira',
      0,
      'JIRA_BASE_URL environment variable is not set'
    );
  if (!email)
    throw new ExternalServiceError(
      'fetch_jira_ticket',
      'Jira',
      0,
      'JIRA_EMAIL environment variable is not set'
    );
  if (!apiToken)
    throw new ExternalServiceError(
      'fetch_jira_ticket',
      'Jira',
      0,
      'JIRA_API_TOKEN environment variable is not set'
    );

  const url = buildJiraUrl(baseUrl, ticketId);
  const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');

  log.info(`Fetching Jira ticket ${ticketId} from ${baseUrl}`);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new ExternalServiceError('fetch_jira_ticket', 'Jira', 0, `Network error: ${msg}`);
  }

  if (!response.ok) {
    let body = '';
    try {
      body = await response.text();
    } catch {
      // ignore body read failure
    }
    throw new ExternalServiceError(
      'fetch_jira_ticket',
      'Jira',
      response.status,
      `HTTP ${response.status}: ${body.slice(0, 500)}`
    );
  }

  const data = (await response.json()) as JiraApiIssue;

  // Flatten description from ADF to plain text
  let descriptionText: string;
  if (typeof data.fields.description === 'string') {
    descriptionText = data.fields.description;
  } else {
    descriptionText = flattenAdf(data.fields.description as AdfNode | null);
  }

  // Parse acceptance criteria
  let acPattern: RegExp | undefined;
  if (process.env.JIRA_AC_PATTERN) {
    try {
      acPattern = new RegExp(process.env.JIRA_AC_PATTERN, 'gm');
    } catch {
      log.warn(`Invalid JIRA_AC_PATTERN: "${process.env.JIRA_AC_PATTERN}", using default`);
    }
  }

  const acceptanceCriteria = parseAcceptanceCriteria(descriptionText, acPattern);

  // Extract linked ticket keys
  const linkedTickets: string[] = [];
  if (data.fields.issuelinks) {
    for (const link of data.fields.issuelinks) {
      if (link.outwardIssue?.key) linkedTickets.push(link.outwardIssue.key);
      if (link.inwardIssue?.key) linkedTickets.push(link.inwardIssue.key);
    }
  }

  const ticket: JiraTicket = {
    id: data.id,
    key: data.key,
    summary: data.fields.summary,
    description: descriptionText,
    status: data.fields.status.name,
    labels: data.fields.labels ?? [],
    linkedTickets,
    acceptanceCriteria,
  };

  log.info(`Fetched ${ticketId}: "${ticket.summary}" with ${acceptanceCriteria.length} AC`);
  return ticket;
}
