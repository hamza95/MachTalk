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
})();
