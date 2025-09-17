(() => {
  "use strict";

  const container = window.WAT_RUNTIME?.container;
  if (!container) return;

  container.register("TranslationAdapter", (c) => {
    const factory = window.WAT_INFRA_TRANSLATION?.createOpenAIAdapter;
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/TranslationAdapter]");
    const authService = c.resolve("AuthService");
    return factory({ logger, authService });
  });

  container.register("TranslationService", (c) => {
    const serviceFactory = window.WAT_APP_TRANSLATION?.createTranslationService;
    const adapter = c.resolve("TranslationAdapter");
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/TranslationService]");
    return serviceFactory({ adapter, logger });
  });

  container.register("HistoryTranslationService", (c) => {
    const serviceFactory = window.WAT_APP_TRANSLATION?.createHistoryTranslationService;
    const adapter = c.resolve("TranslationAdapter");
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/HistoryTranslation]");
    return serviceFactory({ adapter, logger });
  });

  container.register("HistoryFlow", (c) => {
    const factory = window.WAT_INTERFACE?.createHistoryFlow;
    if (typeof factory !== "function") throw new Error("createHistoryFlow no disponible");
    const translationService = c.resolve("HistoryTranslationService");
    return factory({ translationService });
  });
})();
