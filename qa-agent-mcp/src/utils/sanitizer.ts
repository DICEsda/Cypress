/**
 * Input validation and path safety utilities.
 * Prevents path traversal and injection attacks in tool inputs.
 */

import path from 'node:path';

/**
 * Resolve and validate a file path is within the project root.
 * Throws on path traversal attempts.
 */
export function sanitizePath(inputPath: string, projectRoot: string): string {
  const resolved = path.resolve(projectRoot, inputPath);

  if (!resolved.startsWith(path.resolve(projectRoot))) {
    throw new Error(`Path traversal detected: "${inputPath}" resolves outside project root`);
  }

  return resolved;
}

/**
 * Check if a resolved path is within the project root.
 */
export function isWithinProject(resolvedPath: string, projectRoot: string): boolean {
  return path.resolve(resolvedPath).startsWith(path.resolve(projectRoot));
}

/** Pattern: 1-10 uppercase letters, dash, 1-5 digits */
const TICKET_ID_PATTERN = /^[A-Z]{1,10}-\d{1,5}$/;

/**
 * Validate and return a Jira ticket ID.
 * Throws on invalid format.
 */
export function sanitizeTicketId(ticketId: string): string {
  const trimmed = ticketId.trim();

  if (!TICKET_ID_PATTERN.test(trimmed)) {
    throw new Error(`Invalid ticket ID: "${ticketId}". Expected format: PROJ-123`);
  }

  return trimmed;
}
