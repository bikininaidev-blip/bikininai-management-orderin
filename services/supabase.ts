// src/services/supabase.ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  (import.meta as any).env?.VITE_SUPABASE_URL || '';

// console.log('[Supabase] URL =', SUPABASE_URL);

const SUPABASE_ANON_KEY =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('[Supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
}

export const PROJECT_REF = (() => {
  try {
    return new URL(SUPABASE_URL).hostname.split('.')[0] || 'supabase';
  } catch {
    return 'supabase';
  }
})();
export const STORAGE_KEY = `sb-${PROJECT_REF}-orderin-pos-auth`;

// --------------------
// In-memory lock to avoid navigator.locks deadlocks/hangs
// Signature matches auth-js lock(name, acquireTimeout, fn)
// --------------------
type LockFn = <R>(name: string, acquireTimeout: number, fn: () => Promise<R>) => Promise<R>;

const createInMemoryLock = (): LockFn => {
  const queues = new Map<string, Promise<void>>();

  return async <R,>(name: string, acquireTimeout: number, fn: () => Promise<R>): Promise<R> => {
    const prev = queues.get(name) || Promise.resolve();

    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });

    // Chain the queue
    queues.set(name, prev.then(() => next));

    // Wait for previous holder, but NEVER forever.
    const waitPrev = (async () => {
      await prev;
    })();

    const timeoutMs =
      acquireTimeout === -1 ? 8000 : acquireTimeout <= 0 ? 0 : acquireTimeout; // cap infinite to 8s

    if (timeoutMs === 0) {
      // "ifAvailable" style: if currently locked, fail fast
      // We consider it locked if prev hasn't resolved yet.
      let locked = true;
      await Promise.race([
        waitPrev.then(() => {
          locked = false;
        }),
        Promise.resolve(),
      ]);
      if (locked) {
        // release our queued placeholder to not block others
        release();
        // cleanup: only delete if we are still the last entry
        if (queues.get(name) === prev.then(() => next)) queues.delete(name);
        throw new Error(`Lock "${name}" not immediately available`);
      }
    } else {
      // Wait with timeout
      await Promise.race([
        waitPrev,
        new Promise<void>((_, reject) =>
          setTimeout(() => reject(new Error(`Lock "${name}" acquire timeout`)), timeoutMs)
        ),
      ]);
    }

    try {
      return await fn();
    } finally {
      // release lock for next queued op
      release();

      // cleanup when queue drains
      const current = queues.get(name);
      if (current) {
        // once "next" resolves, clear map if no one else chained after us
        next.then(() => {
          if (queues.get(name) === current) queues.delete(name);
        });
      }
    }
  };
};

// Global singleton slot
const g = globalThis as any;
const existing = g.__orderinSupabaseClient as SupabaseClient | undefined;

export const supabase: SupabaseClient =
  existing ??
  createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storageKey: STORAGE_KEY,
      persistSession: true,

      // keep off; we'll refresh manually in AuthContext
      autoRefreshToken: false,

      // hash router; no oauth url parsing
      detectSessionInUrl: false,

      // ✅ CRITICAL: bypass navigator.locks entirely
      lock: createInMemoryLock(),
    },
  });

if (!existing) {
  g.__orderinSupabaseClient = supabase;
//   console.log('[Supabase] client ready', { storageKey: STORAGE_KEY });
} else {
//   console.log('[Supabase] client reused', { storageKey: STORAGE_KEY });
}
