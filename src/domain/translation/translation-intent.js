(() => {
  "use strict";

  const ns = window.WAT_DOMAIN_TRANSLATION || (window.WAT_DOMAIN_TRANSLATION = {});

  function normalizeLang(code) {
    const value = String(code || "").trim().toLowerCase();
    if (!value) return null;
    return value.slice(0, 10);
  }

  function createTranslationIntent({ text, targetLang, mode, metadata } = {}) {
    const content = String(text || "").trim();
    if (!content) {
      const err = new Error("Texto vacío");
      err.code = "TEXT_EMPTY";
      throw err;
    }
    const lang = normalizeLang(targetLang) || null;
    const intentMode = (mode === "more" || mode === "full" || mode === "history") ? mode : "standard";
    return Object.freeze({
      text: content,
      targetLang: lang,
      mode: intentMode,
      metadata: metadata || {},
      withTarget(langCode) {
        return createTranslationIntent({ text: content, targetLang: langCode, mode: intentMode, metadata });
      }
    });
  }

  ns.createTranslationIntent = ns.createTranslationIntent || createTranslationIntent;
  ns.normalizeLang = ns.normalizeLang || normalizeLang;
})();
