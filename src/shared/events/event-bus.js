(() => {
  "use strict";

  const ns = window.WAT_EVENTS || (window.WAT_EVENTS = {});

  function createEventBus({ logger } = {}) {
    const listeners = new Map();

    function subscribe(type, handler) {
      if (typeof handler !== "function") throw new Error("[WAT/event-bus] Handler must be a function");
      const key = String(type || "");
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key).add(handler);
      return () => listeners.get(key)?.delete(handler);
    }

    function once(type, handler) {
      const off = subscribe(type, (...args) => {
        try { handler(...args); }
        finally { off(); }
      });
      return off;
    }

    function publish(type, payload) {
      const key = String(type || "");
      const subs = listeners.get(key);
      if (!subs || !subs.size) return;
      for (const fn of [...subs]) {
        try { fn(payload); }
        catch (err) {
          (logger?.error || console.error)("[WAT/event-bus] handler error", err);
        }
      }
    }

    function clear(type) {
      if (typeof type === "string") {
        listeners.delete(type);
        return;
      }
      listeners.clear();
    }

    return { subscribe, once, publish, clear };
  }

  ns.createEventBus = ns.createEventBus || createEventBus;
})();
