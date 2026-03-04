/**
 * In-memory session cache with optional TTL.
 * Lives for the duration of the MCP server process (one Claude Code session).
 */

interface CacheEntry {
  value: unknown;
  expiresAt: number | null;
}

export class SessionCache {
  private store = new Map<string, CacheEntry>();

  constructor(private readonly defaultTtlMs: number | null = null) {}

  set(key: string, value: unknown, ttlMs?: number): void {
    const ttl = ttlMs ?? this.defaultTtlMs;
    this.store.set(key, {
      value,
      expiresAt: ttl ? Date.now() + ttl : null,
    });
  }

  get(key: string): unknown {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    return entry.value;
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

/** Singleton cache instance for the server session */
export const cache = new SessionCache();
