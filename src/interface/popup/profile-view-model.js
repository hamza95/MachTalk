(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});
  const ns = root.POPUP || (root.POPUP = {});
  window.WAT_POPUP = ns;

  const KEY_MAP = {
    me: "yourProfile",
    native: "nativeLang",
    country: "countryIso",
    about: "about",
    aboutPh: "aboutPlaceholder",
    save: "save",
    saving: "saving",
    saved: "saved",
    help: "help"
  };

  function toPlain(entity) {
    if (!entity) return { native_lang: "", lang: "", country: "auto", about: "" };
    if (typeof entity.toJSON === "function") return entity.toJSON();
    return {
      native_lang: entity.native_lang || entity.lang || "es",
      lang: entity.lang || entity.native_lang || "es",
      country: entity.country || "auto",
      about: entity.about || ""
    };
  }

  function createProfileViewModel() {
    const container = root.container || window.WAT_RUNTIME?.container;
    if (!container) throw new Error("[WAT/ProfileVM] Container no disponible");

    const profileService = container.resolve("ProfileService");
    const eventBus = container.resolve("EventBus");
    const loggerFactory = container.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/ProfileVM]");
    const PROFILE_EVENTS = window.WAT_APP_PROFILE?.PROFILE_EVENTS || {};

    const listeners = new Set();
    let state = {
      lang: "es",
      strings: {},
      profile: toPlain(null)
    };

    function buildStrings(lang) {
      const res = {};
      Object.entries(KEY_MAP).forEach(([alias, key]) => {
        try {
          res[alias] = profileService.translate(lang, key) || key;
        } catch {
          res[alias] = key;
        }
      });
      return res;
    }

    function notify() {
      for (const cb of listeners) {
        try { cb(state); } catch (err) { logger.error("listener error", err); }
      }
    }

    async function refresh() {
      try {
        const profileEntity = await profileService.getUserProfile();
        const lang = await profileService.currentUiLang();
        state = {
          lang,
          strings: buildStrings(lang),
          profile: toPlain(profileEntity)
        };
        notify();
        return state;
      } catch (err) {
        logger.error("No se pudo cargar perfil", err);
        throw err;
      }
    }

    async function saveProfile(patch) {
      await profileService.updateUserProfile(patch);
      return await refresh();
    }

    function onChange(cb) {
      if (typeof cb === "function") listeners.add(cb);
      return () => listeners.delete(cb);
    }

    if (eventBus && PROFILE_EVENTS.USER_UPDATED) {
      eventBus.subscribe(PROFILE_EVENTS.USER_UPDATED, () => {
        refresh().catch((err) => logger.error(err));
      });
    }

    function stringsForLang(lang) {
      const code = String(lang || "").toLowerCase().startsWith("en") ? "en" : "es";
      return buildStrings(code);
    }

    return {
      getState: () => state,
      refresh,
      saveProfile,
      onChange,
      stringsForLang
    };
  }

  ns.createProfileViewModel = ns.createProfileViewModel || createProfileViewModel;
})();
