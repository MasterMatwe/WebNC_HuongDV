import { Injectable } from '@nestjs/common';

export const CACHE_STORE = Symbol('CACHE_STORE');

/**
 * Port for Search Cache.
 * Phase 2 uses InMemoryCacheStore (TTL-based).
 * Swap with RedisCacheStore when connecting Redis later.
 */
export interface ICacheStore {
  getDriverName(): string;
  get<T>(key: string): T | null;
  set<T>(key: string, value: T, ttlMs: number): void;
  clear(): void;
}

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

@Injectable()
export class InMemoryCacheStore implements ICacheStore {
  private readonly store = new Map<string, CacheEntry>();

  getDriverName(): string {
    return 'in-memory-ttl-cache (redis-ready)';
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  clear(): void {
    this.store.clear();
  }
}
