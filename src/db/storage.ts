import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

type Failure = 'read' | 'write' | 'remove';
type Backend = {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<unknown> | unknown;
  removeItem: (key: string) => Promise<unknown> | unknown;
};

/** Serial writes and a read barrier prevent overwriting unread data. */
export function createReliableStorage(backend: Backend) {
  let snapshot: Readonly<Record<string, Failure>> = {};
  const listeners = new Set<() => void>();
  const readable = new Set<string>();
  const pending = new Map<string, { value: string | null }>();
  let queue: Promise<void> = Promise.resolve();
  const report = (key: string, failure?: Failure) => {
    if (snapshot[key] === failure) return;
    const next = { ...snapshot };
    if (failure) next[key] = failure; else delete next[key];
    snapshot = next;
    listeners.forEach(listener => listener());
  };
  const enqueue = (key: string, value: string | null) => {
    // Ignore early default-state writes; a failed read must not become a reset.
    if (!readable.has(key) || snapshot[key] === 'read') return Promise.resolve();
    const request = { value };
    pending.set(key, request);
    queue = queue.then(async () => {
      if (!readable.has(key) || snapshot[key] === 'read') return;
      try {
        if (value === null) await backend.removeItem(key); else await backend.setItem(key, value);
        if (pending.get(key) === request) { pending.delete(key); report(key); }
      } catch { report(key, value === null ? 'remove' : 'write'); }
    });
    return queue;
  };
  const storage: StateStorage = {
    getItem: async key => {
      await queue;
      try {
        const value = await backend.getItem(key);
        if (value !== null) {
          const document = JSON.parse(value);
          if (!document || typeof document !== 'object' || !document.state || typeof document.state !== 'object' || Array.isArray(document.state)) {
            throw new Error('Invalid saved state');
          }
        }
        readable.add(key);
        if (snapshot[key] === 'read') report(key);
        return value;
      } catch {
        readable.delete(key); report(key, 'read');
        throw new Error('Saved data could not be read.');
      }
    },
    setItem: (key, value) => enqueue(key, value),
    removeItem: key => enqueue(key, null),
  };
  const flush = async (key?: string) => {
    let checkpoint: Promise<void>;
    do { checkpoint = queue; await checkpoint; } while (checkpoint !== queue);
    if (key ? snapshot[key] : Object.keys(snapshot).length) throw new Error('Saved data is not safely persisted.');
  };
  return {
    storage,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getSnapshot: () => snapshot,
    flush,
    retry: async () => { for (const [key, request] of [...pending]) await enqueue(key, request.value); await flush(); },
  };
}

const backend: Backend = Platform.OS === 'web' ? {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: key => window.localStorage.removeItem(key),
} : AsyncStorage;
export const storageHealth = createReliableStorage(backend);
export const zustandStorage = storageHealth.storage;
