(() => {
  "use strict";

  const ns = window.WAT_STORAGE || (window.WAT_STORAGE = {});

  function createStorageRepository({ driver, namespace, defaults = {}, validate }) {
    if (!driver || typeof driver.get !== "function") throw new Error("[WAT/storage-repo] Driver with get/set/remove required");
    const key = namespace || "WAT_STATE";
    const listeners = new Set();

    async function read() {
      const raw = await driver.get(key);
      const data = raw?.[key] || {};
      const merged = { ...defaults, ...data };
      if (typeof validate === "function") validate(merged);
      return merged;
    }

    async function write(next) {
      const payload = typeof next === "function" ? next(await read()) : next;
      if (typeof payload !== "object" || !payload) throw new Error("[WAT/storage-repo] write expects an object");
      if (typeof validate === "function") validate(payload);
      await driver.set({ [key]: payload });
    }

    async function merge(diff) {
      if (typeof diff !== "object" || !diff) return;
      const current = await read();
      await write({ ...current, ...diff });
    }

    async function remove() {
      await driver.remove(key);
    }

    function onChange(cb) {
      if (typeof cb !== "function") return () => {};
      listeners.add(cb);
      return () => listeners.delete(cb);
    }

    chrome?.storage?.onChanged?.addListener((changes, area) => {
      if (!changes || !changes[key]) return;
      for (const cb of [...listeners]) {
        try { cb({ area, newValue: changes[key].newValue, oldValue: changes[key].oldValue }); }
        catch (err) { console.error("[WAT/storage-repo] listener error", err); }
      }
    });

    return { read, write, merge, remove, onChange };
  }

  ns.createStorageRepository = ns.createStorageRepository || createStorageRepository;
})();
