(() => {
  "use strict";

  const ns = window.WAT_APP_TRANSLATION || (window.WAT_APP_TRANSLATION = {});
  const createIntent = window.WAT_DOMAIN_TRANSLATION?.createTranslationIntent;

  function createTranslationService({ adapter, logger }) {
    if (!adapter) throw new Error("[WAT/translation-service] adapter requerido");
    const log = logger || console;

    async function ensureIntent(payload) {
      if (!createIntent) return payload;
      try {
        return createIntent(payload);
      } catch (err) {
        log.error("[WAT/translation-service] Intent inválido", err);
        throw err;
      }
    }

    async function translateStandard({ text, targetLang, metadata } = {}) {
      const intent = await ensureIntent({ text, targetLang, metadata });
      return await adapter.translate({ text: intent.text, targetLang: intent.targetLang, metadata: intent.metadata });
    }

    async function translateExtended({ text, targetLang, metadata } = {}) {
      const intent = await ensureIntent({ text, targetLang, metadata, mode: "more" });
      return await adapter.translateMore({ text: intent.text, targetLang: intent.targetLang, metadata: intent.metadata });
    }

    async function translateAuto({ text, targetLang, hints, metadata } = {}) {
      const intent = await ensureIntent({ text, targetLang, metadata, mode: "auto" });
      if (typeof adapter.translateAuto === "function") {
        return await adapter.translateAuto({ text: intent.text, targetLang: intent.targetLang, hints, metadata: intent.metadata });
      }
      return await translateStandard({ text: intent.text, targetLang: intent.targetLang, metadata: intent.metadata });
    }

    return {
      translateStandard,
      translateExtended,
      translateAuto
    };
  }

  ns.createTranslationService = ns.createTranslationService || createTranslationService;
})();
