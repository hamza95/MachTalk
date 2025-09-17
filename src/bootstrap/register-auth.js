(() => {
  "use strict";

  const container = window.WAT_RUNTIME?.container;
  if (!container) return;

  container.register("AuthStorageRepository", (c) => {
    const createRepo = c.resolve("createStorageRepository");
    const drivers = c.resolve("StorageDrivers");
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/AuthRepo]");
    const defaults = { currentUserId: null, users: {} };
    return createRepo({
      driver: drivers.local,
      namespace: "WAT_AUTH_STATE_V2",
      defaults,
      validate: (state) => {
        if (!state || typeof state !== "object") throw new Error("Estado inválido");
        if (state.currentUserId && typeof state.currentUserId !== "string") throw new Error("currentUserId inválido");
        if (state.users && typeof state.users !== "object") throw new Error("users inválido");
      }
    });
  });

  container.register("AuthRepository", (c) => {
    const repoFactory = window.WAT_INFRA_AUTH?.createAuthRepository;
    const createUserAccount = window.WAT_DOMAIN_AUTH?.createUserAccount;
    const createApiToken = window.WAT_DOMAIN_AUTH?.createApiToken;
    const loggerFactory = c.resolve("LoggerFactory");
    const storageRepo = c.resolve("AuthStorageRepository");
    const logger = loggerFactory("[WAT/AuthRepository]");
    return repoFactory({
      storageRepo,
      createUserAccount,
      createApiToken,
      logger
    });
  });

  container.register("AuthService", (c) => {
    const serviceFactory = window.WAT_APP_AUTH?.createAuthService;
    const repository = c.resolve("AuthRepository");
    const eventBus = c.resolve("EventBus");
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/AuthService]");
    return serviceFactory({ repository, eventBus, logger });
  });
})();
