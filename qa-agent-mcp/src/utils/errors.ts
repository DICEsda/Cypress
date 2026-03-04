/**
 * Structured error types for MCP tools.
 * Every tool error includes the tool name for traceability.
 */

export class ToolError extends Error {
  constructor(
    public readonly tool: string,
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(`[${tool}] ${message}`);
    this.name = 'ToolError';
  }

  /** Format for MCP tool error response */
  toToolResult() {
    return {
      content: [{ type: 'text' as const, text: this.message }],
      isError: true,
    };
  }
}

export class ValidationError extends ToolError {
  constructor(
    tool: string,
    public readonly field: string,
    message: string
  ) {
    super(tool, `Invalid ${field}: ${message}`);
    this.name = 'ValidationError';
  }
}

export class ExternalServiceError extends ToolError {
  constructor(
    tool: string,
    public readonly service: string,
    public readonly statusCode: number,
    message: string
  ) {
    super(tool, `${service} (${statusCode}): ${message}`, { service, statusCode });
    this.name = 'ExternalServiceError';
  }
}
