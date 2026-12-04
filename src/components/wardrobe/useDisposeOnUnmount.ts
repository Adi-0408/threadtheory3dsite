import { useEffect } from 'react';

const pending = new WeakMap<object, number>();

/** Defers disposal one task so React StrictMode's effect replay can cancel it. */
export function useDisposeOnUnmount<T extends { dispose(): void }>(resource: T | null): void {
  useEffect(() => {
    if (!resource) return;
    const previous = pending.get(resource);
    if (previous !== undefined) {
      window.clearTimeout(previous);
      pending.delete(resource);
    }
    return () => {
      const id = window.setTimeout(() => {
        resource.dispose();
        pending.delete(resource);
      }, 0);
      pending.set(resource, id);
    };
  }, [resource]);
}
