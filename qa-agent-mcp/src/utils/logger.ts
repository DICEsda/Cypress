/**
 * Stderr logger for MCP server.
 * IMPORTANT: stdout is reserved for MCP JSON-RPC. All logging goes to stderr.
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

const LEVEL_LABELS: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.ERROR]: 'ERROR',
};

type WriteFn = (message: string) => void;

export interface Logger {
  debug: (message: string) => void;
  info: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string) => void;
}

export function createLogger(
  prefix: string,
  writeFn: WriteFn = (msg) => process.stderr.write(msg + '\n'),
  minLevel: LogLevel = LogLevel.DEBUG
): Logger {
  function log(level: LogLevel, message: string): void {
    if (level < minLevel) return;
    const ts = new Date().toISOString();
    writeFn(`[${ts}] [${prefix}] ${LEVEL_LABELS[level]}: ${message}`);
  }

  return {
    debug: (msg) => log(LogLevel.DEBUG, msg),
    info: (msg) => log(LogLevel.INFO, msg),
    warn: (msg) => log(LogLevel.WARN, msg),
    error: (msg) => log(LogLevel.ERROR, msg),
  };
}
