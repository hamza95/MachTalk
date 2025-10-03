(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  function resolveHistoryService() {
    try {
      return root.resolve ? root.resolve("HistoryTranslationService") : null;
    } catch (err) {
      console.error("[WAT/history-controller] No se pudo resolver HistoryTranslationService", err);
      return null;
    }
  }

  const service = resolveHistoryService();
  if (!service) return;

  async function translateOneLine(text, targetLang, hints) {
    return await service.translateOneLine(text, targetLang, hints);
  }

  async function translatePreserveLines(text, targetLang, hints) {
    return await service.translatePreserveLines(text, targetLang, hints);
  }

  async function translateAuto(text, targetLang, hints) {
    return await service.translateAuto(text, targetLang, hints);
  }

  root.translation = root.translation || {};
  root.translation.history = {
    translateOneLine,
    translatePreserveLines,
    translateAuto
  };
})();
