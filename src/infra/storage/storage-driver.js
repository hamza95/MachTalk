(() => {
  "use strict";

  const ns = window.WAT_STORAGE || (window.WAT_STORAGE = {});

  function createChromeStorageDriver(area) {
    const areaName = area === "local" ? "local" : "sync";
    const bucket = chrome?.storage?.[areaName];
    if (!bucket) throw new Error(`[WAT/storage] Missing chrome.storage.${areaName}`);

    async function get(keys) {
      return await new Promise((resolve, reject) => {
        try {
          bucket.get(keys, (result) => {
            const err = chrome.runtime?.lastError;
            if (err) { reject(err); return; }
            resolve(result || {});
          });
        } catch (err) {
          reject(err);
        }
      });
    }

    async function set(values) {
      return await new Promise((resolve, reject) => {
        try {
          bucket.set(values, () => {
            const err = chrome.runtime?.lastError;
            if (err) { reject(err); return; }
            resolve(true);
          });
        } catch (err) {
          reject(err);
        }
      });
    }

    async function remove(keys) {
      return await new Promise((resolve, reject) => {
        try {
          bucket.remove(keys, () => {
            const err = chrome.runtime?.lastError;
            if (err) { reject(err); return; }
            resolve(true);
          });
        } catch (err) {
          reject(err);
        }
      });
    }

    return { get, set, remove };
  }

  ns.createChromeStorageDriver = ns.createChromeStorageDriver || createChromeStorageDriver;
})();
