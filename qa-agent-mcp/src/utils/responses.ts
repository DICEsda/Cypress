/**
 * Helper functions for building MCP tool responses.
 * Enforces consistent response shape across all tools.
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

/** Return a successful text response */
export function success(text: string): CallToolResult {
  return {
    content: [{ type: 'text' as const, text }],
  };
}

/** Return an error response */
export function error(text: string): CallToolResult {
  return {
    content: [{ type: 'text' as const, text }],
    isError: true,
  };
}

/** Return a JSON-serialized response */
export function jsonResult(data: unknown): CallToolResult {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}
