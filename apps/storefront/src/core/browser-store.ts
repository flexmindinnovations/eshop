'use client';

import { useSyncExternalStore } from 'react';

export interface BrowserStore<Value> {
  get: () => Value;
  set: (value: Value) => void;
  subscribe: (listener: () => void) => () => void;
  /** What the server renders, because it cannot see the browser's storage. */
  emptyValue: Value;
}

/**
 * A value saved in localStorage and shared by every component and open tab.
 * `parse` checks what was saved and returns the empty value for anything unusable.
 */
export function createBrowserStore<Value>(
  storageKey: string,
  emptyValue: Value,
  parse: (saved: unknown) => Value,
): BrowserStore<Value> {
  let current: Value | null = null;
  const listeners = new Set<() => void>();

  function read(): Value {
    try {
      const text = localStorage.getItem(storageKey);
      return text === null ? emptyValue : parse(JSON.parse(text));
    } catch {
      // Storage is blocked, or its content was damaged.
      return emptyValue;
    }
  }

  function notify() {
    for (const listener of listeners) {
      listener();
    }
  }

  function handleStorageEvent(event: StorageEvent) {
    // Another tab changed the value. The key is null when it cleared everything.
    if (event.key === storageKey || event.key === null) {
      current = read();
      notify();
    }
  }

  return {
    emptyValue,
    get() {
      if (current === null) {
        current = read();
      }
      return current;
    },
    set(value) {
      current = value;
      try {
        localStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        // Storage is blocked or full. The value still works until the page is closed.
      }
      notify();
    },
    subscribe(listener) {
      if (listeners.size === 0) {
        window.addEventListener('storage', handleStorageEvent);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener('storage', handleStorageEvent);
        }
      };
    },
  };
}

export function useBrowserStore<Value>(store: BrowserStore<Value>): Value {
  return useSyncExternalStore(
    store.subscribe,
    store.get,
    () => store.emptyValue,
  );
}
