const listeners = new Set<() => void>();

/** Call this when the shopper asks for another page, before it starts to load. */
export function reportLeavingPage() {
  for (const listener of listeners) {
    listener();
  }
}

/** Runs the function when the shopper presses a link, searches or goes back. Returns a cleanup. */
export function onLeavingPage(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}
