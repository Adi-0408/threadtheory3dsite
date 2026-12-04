let activeListeners = 0;
let installed = false;

export function getActiveListenerCount(): number {
  return activeListeners;
}

// Installed before React mounts, and omitted entirely from production builds.
export function installDebugListenerTracking(): void {
  if (!import.meta.env.DEV || !new URLSearchParams(window.location.search).has('debug') || installed) return;
  installed = true;
  const originalAdd = EventTarget.prototype.addEventListener;
  const originalRemove = EventTarget.prototype.removeEventListener;
  const registrations = new WeakMap<EventTarget, Map<EventListenerOrEventListenerObject, Set<string>>>();
  const keyFor = (type: string, options?: boolean | AddEventListenerOptions | EventListenerOptions) =>
    `${type}:${typeof options === 'boolean' ? options : Boolean(options?.capture)}`;

  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (listener) {
      let byListener = registrations.get(this);
      if (!byListener) {
        byListener = new Map();
        registrations.set(this, byListener);
      }
      let keys = byListener.get(listener);
      if (!keys) {
        keys = new Set();
        byListener.set(listener, keys);
      }
      const key = keyFor(type, options);
      if (!keys.has(key)) {
        keys.add(key);
        activeListeners++;
      }
    }
    return originalAdd.call(this, type, listener, options);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    if (listener) {
      const keys = registrations.get(this)?.get(listener);
      const key = keyFor(type, options);
      if (keys?.delete(key)) activeListeners--;
    }
    return originalRemove.call(this, type, listener, options);
  };
}
