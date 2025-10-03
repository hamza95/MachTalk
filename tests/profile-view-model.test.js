const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let container;
let profileService;
let eventBus;
let subscribers;
let logs;

beforeEach(() => {
  global.window = { WAT: {}, WAT_RUNTIME: {}, WAT_APP_PROFILE: {} };
  window.WAT_APP_PROFILE.PROFILE_EVENTS = {
    USER_UPDATED: "profile:user-updated"
  };

  subscribers = {};
  logs = { error: [] };

  profileService = {
    getUserProfile: async () => ({ native_lang: "es", country: "auto", about: "" }),
    currentUiLang: async () => "es",
    updateUserProfile: async () => {},
    translate: (lang, key) => {
      const dict = lang === "es" ? {
        yourProfile: "Tu perfil",
        nativeLang: "Idioma nativo",
        countryIso: "País (ISO) o “auto”",
        about: "Sobre mí (opcional)",
        aboutPlaceholder: "Breve descripción",
        save: "Guardar",
        saving: "Guardando…",
        saved: "✓ Guardado",
        help: "Ayuda"
      } : {};
      return dict[key];
    }
  };

  eventBus = {
    subscribe(type, fn) {
      subscribers[type] = fn;
    }
  };

  container = {
    resolve(token) {
      switch (token) {
        case "ProfileService":
          return profileService;
        case "EventBus":
          return eventBus;
        case "LoggerFactory":
          return () => ({
            error: (...args) => logs.error.push(args)
          });
        default:
          throw new Error("Unknown token " + token);
      }
    }
  };

  window.WAT_RUNTIME.container = container;
  window.WAT.container = container;
  window.WAT.POPUP = {};
  delete require.cache[require.resolve("../src/interface/popup/profile-view-model.js")];
});

function createVM(overrides = {}) {
  Object.assign(profileService, overrides.profileService);
  const factory = (() => {
    require("../src/interface/popup/profile-view-model.js");
    return window.WAT_POPUP.createProfileViewModel;
  })();
  return factory();
}

test("refresh loads profile and strings", async () => {
  const vm = createVM();
  const state = await vm.refresh();
  assert.equal(state.profile.native_lang, "es");
  assert.equal(state.strings.me, "Tu perfil");
});

test("saveProfile delegates to service and refreshes", async () => {
  let savedPatch = null;
  profileService.updateUserProfile = async (patch) => { savedPatch = patch; };
  const vm = createVM();
  await vm.saveProfile({ native_lang: "en" });
  assert.deepEqual(savedPatch, { native_lang: "en" });
});

test("event bus refreshes state", async () => {
  let refreshed = false;
  const vm = createVM();
  vm.onChange(() => { refreshed = true; });
  await vm.refresh();
  profileService.getUserProfile = async () => ({ native_lang: "en", country: "US", about: "hello" });
  refreshed = false;
  const handler = subscribers[window.WAT_APP_PROFILE.PROFILE_EVENTS.USER_UPDATED];
  assert.ok(typeof handler === "function");
  handler();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(refreshed, true);
});
