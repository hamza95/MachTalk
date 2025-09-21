(() => {
  "use strict";

  const container = window.WAT_RUNTIME?.container;
  if (!container) return;

  container.register("UserProfileStorage", (c) => {
    const createRepo = c.resolve("createStorageRepository");
    const drivers = c.resolve("StorageDrivers");
    return createRepo({
      driver: drivers.local,
      namespace: "WATR_USER_PROFILE_V1",
      defaults: { native_lang: "en", lang: "en", country: "auto", about: "" }
    });
  });

  container.register("ContactProfileStorage", (c) => {
    const createRepo = c.resolve("createStorageRepository");
    const drivers = c.resolve("StorageDrivers");
    return createRepo({
      driver: drivers.local,
      namespace: "WATR_CONTACTS_BY_CHAT_V2",
      defaults: {}
    });
  });

  container.register("ProfileRepository", (c) => {
    const repoFactory = window.WAT_INFRA_PROFILE?.createProfileRepository;
    const createUserProfile = window.WAT_DOMAIN_PROFILE?.createUserProfile;
    const createContactProfile = window.WAT_DOMAIN_PROFILE?.createContactProfile;
    const userStorageRepo = c.resolve("UserProfileStorage");
    const contactStorageRepo = c.resolve("ContactProfileStorage");
    return repoFactory({ userStorageRepo, contactStorageRepo, createUserProfile, createContactProfile });
  });

  container.register("ProfileService", (c) => {
    const serviceFactory = window.WAT_APP_PROFILE?.createProfileService;
    const repository = c.resolve("ProfileRepository");
    const eventBus = c.resolve("EventBus");
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/ProfileService]");
    return serviceFactory({ repository, eventBus, logger });
  });
})();
