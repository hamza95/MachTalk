(() => {
  "use strict";

  const ns = window.WAT_APP_TRANSLATION || (window.WAT_APP_TRANSLATION = {});

  function createHistoryTranslationService({ adapter, logger }) {
    if (!adapter || typeof adapter.translateHistory !== "function") {
      throw new Error("[WAT/history-service] adapter.translateHistory requerido");
    }
    const log = logger || console;

    const mem = new Map();
    const SS_KEY = "WAT_HIST_CACHE_V3";

    function loadSessionCache() {
      try {
        return JSON.parse(sessionStorage.getItem(SS_KEY) || "{}");
      } catch (err) {
        log.warn("[WAT/history-service] No se pudo leer cache de sesión", err);
        return {};
      }
    }

    function saveSessionCache(cache) {
      try {
        sessionStorage.setItem(SS_KEY, JSON.stringify(cache));
      } catch (err) {
        log.warn("[WAT/history-service] No se pudo guardar cache de sesión", err);
      }
    }

    const sessionCache = loadSessionCache();

    function serializeHints(hints) {
      if (!hints) return "";
      if (typeof hints === "string") return hints;
      if (typeof hints !== "object") return String(hints);
      try {
        const keys = Object.keys(hints).sort();
        return JSON.stringify(hints, keys);
      } catch (err) {
        log.warn("[WAT/history-service] No se pudo serializar hints", err);
        return String(hints);
      }
    }

    function cacheKey({ text, targetLang, mode, hints }) {
      return `${mode || "one"}::${targetLang || "auto"}::${serializeHints(hints)}::${text}`;
    }

    async function translate({ text, targetLang, mode, hints }) {
      const key = cacheKey({ text, targetLang, mode, hints });
      if (mem.has(key)) return mem.get(key);
      if (sessionCache[key]) {
        const cached = sessionCache[key];
        mem.set(key, cached);
        return cached;
      }

      const result = await adapter.translateHistory({ text, targetLang, mode, hints });
      mem.set(key, result);
      sessionCache[key] = result;
      saveSessionCache(sessionCache);
      return result;
    }

    async function translateOneLine(text, targetLang, hints) {
      return await translate({ text, targetLang, mode: "one", hints });
    }

    async function translatePreserveLines(text, targetLang, hints) {
      return await translate({ text, targetLang, mode: "lines", hints });
    }

    async function translateAuto(text, targetLang, hints) {
      const hasLines = /\n/.test(text) || /^[\s\-•\d]/m.test(text);
      return hasLines
        ? translatePreserveLines(text, targetLang, hints)
        : translateOneLine(text, targetLang, hints);
    }

    return {
      translateOneLine,
      translatePreserveLines,
      translateAuto
    };
  }

  ns.createHistoryTranslationService = ns.createHistoryTranslationService || createHistoryTranslationService;
})();
