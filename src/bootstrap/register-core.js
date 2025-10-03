(() => {
  "use strict";

  const container = window.WAT_RUNTIME?.container;
  if (!container) {
    console.error("[WAT/bootstrap] Missing container");
    return;
  }

  if (!container.has("LoggerFactory")) {
    container.register("LoggerFactory", () => {
      const createLogger = window.WAT_LOGGER?.createLogger;
      return (tag) => createLogger ? createLogger(tag) : console;
    });
  }

  if (!container.has("EventBus")) {
    container.register("EventBus", (c) => {
      const factory = window.WAT_EVENTS?.createEventBus;
      const createLogger = c.resolve("LoggerFactory");
      return factory ? factory({ logger: createLogger("[WAT/EventBus]") }) : {
        subscribe: () => () => {},
        once: () => () => {},
        publish: () => {},
        clear: () => {}
      };
    });
  }

  if (!container.has("StorageDrivers")) {
    container.register("StorageDrivers", () => {
      const createDriver = window.WAT_STORAGE?.createChromeStorageDriver;
      if (!createDriver) return {};
      return {
        sync: createDriver("sync"),
        local: createDriver("local")
      };
    });
  }

  if (!container.has("createStorageRepository")) {
    container.register("createStorageRepository", () => {
      return window.WAT_STORAGE?.createStorageRepository;
    }, { singleton: false });
  }

  if (!container.has("LangDetector") && window.WAT_SHARED?.createLangDetector) {
    container.register("LangDetector", () => window.WAT_SHARED.createLangDetector());
  }

  if (!container.has("ComposerHelpers") && window.WAT_INTERFACE?.createComposerHelpers) {
    container.register("ComposerHelpers", (c) => {
      const detector = c.resolve("LangDetector");
      return window.WAT_INTERFACE.createComposerHelpers({ langDetector: detector });
    });
  }
})();
