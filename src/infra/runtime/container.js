(() => {
  "use strict";

  const ns = window.WAT_RUNTIME || (window.WAT_RUNTIME = {});

  function createContainer({ parent } = {}) {
    const registry = new Map();
    const singletons = new Map();

    function register(key, factory, options = {}) {
      if (typeof key !== "string" || !key) throw new Error("[WAT/container] Invalid key");
      if (typeof factory !== "function") throw new Error(`[WAT/container] Factory for ${key} must be a function`);
      registry.set(key, { factory, options });
      return api;
    }

    function resolve(key) {
      if (singletons.has(key)) return singletons.get(key);
      if (registry.has(key)) {
        const entry = registry.get(key);
        const value = entry.factory(api);
        if (entry.options?.singleton !== false) {
          singletons.set(key, value);
        }
        return value;
      }
      if (parent) return parent.resolve(key);
      throw new Error(`[WAT/container] Unknown dependency: ${key}`);
    }

    function has(key) {
      return registry.has(key) || (!!parent && parent.has(key));
    }

    function createChild() {
      return createContainer({ parent: api });
    }

    function clear() {
      registry.clear();
      singletons.clear();
    }

    const api = { register, resolve, has, createChild, clear };
    return api;
  }

  ns.createContainer = ns.createContainer || createContainer;
  ns.container = ns.container || createContainer();
})();
