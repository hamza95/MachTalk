const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let container;
let authService;
let profileService;
let eventBus;
let subscribers;
let logs;

beforeEach(() => {
  global.window = { WAT: {}, WAT_RUNTIME: {}, WAT_APP_AUTH: {}, WAT_APP_PROFILE: {} };
  window.WAT_APP_AUTH.AUTH_EVENTS = {
    SIGNED_IN: "auth:signed-in",
    SIGNED_OUT: "auth:signed-out",
    ACCOUNT_SWITCHED: "auth:account-switched",
    ACCOUNT_DELETED: "auth:account-deleted"
  };
  window.WAT_APP_PROFILE.PROFILE_EVENTS = {
    USER_UPDATED: "profile:user-updated"
  };

  subscribers = {};
  logs = { info: [], error: [], warn: [] };

  authService = {
    getActiveAccount: async () => null,
    listAccounts: async () => [],
    signIn: async () => {},
    signOut: async () => {},
    switchAccount: async () => {},
    deleteAccount: async () => {}
  };

  profileService = {
    currentUiLang: async () => "es"
  };

  eventBus = {
    subscribe(type, fn) {
      subscribers[type] = fn;
    }
  };

  container = {
    resolve(token) {
      switch (token) {
        case "AuthService":
          return authService;
        case "ProfileService":
          return profileService;
        case "EventBus":
          return eventBus;
        case "LoggerFactory":
          return () => ({
            info: (...args) => logs.info.push(args),
            error: (...args) => logs.error.push(args),
            warn: (...args) => logs.warn.push(args)
          });
        default:
          throw new Error("Unknown token " + token);
      }
    }
  };

  window.WAT_RUNTIME.container = container;
  window.WAT.container = container;
  window.WAT.POPUP = {};
  delete require.cache[require.resolve("../src/interface/popup/auth-view-model.js")];
});

function createVM(extra = {}) {
  Object.assign(authService, extra.authService);
  Object.assign(profileService, extra.profileService);
  const vmFactory = (() => {
    require("../src/interface/popup/auth-view-model.js");
    return window.WAT_POPUP.createAuthViewModel;
  })();
  return vmFactory(extra.options || {});
}

test("refresh loads accounts and strings", async () => {
  authService.getActiveAccount = async () => ({ id: "user@example.com", email: "user@example.com" });
  authService.listAccounts = async () => ([{ id: "user@example.com", email: "user@example.com" }]);
  const vm = createVM();
  const state = await vm.refresh();
  assert.equal(state.active.email, "user@example.com");
  assert.equal(state.accounts.length, 1);
  assert.equal(state.strings.authTitle, "Inicia sesión");
});

test("signIn uses demo token when absent", async () => {
  let signedIn = null;
  authService.signIn = async (payload) => {
    signedIn = payload;
  };
  const vm = createVM();
  await vm.signIn({ email: "user@example.com", token: "" });
  assert.equal(signedIn.email, "user@example.com");
  assert.equal(typeof signedIn.token, "string");
});

test("signOut refreshes state", async () => {
  let refreshCount = 0;
  const vm = createVM({
    authService: {
      signOut: async () => {},
      getActiveAccount: async () => null,
      listAccounts: async () => []
    }
  });
  vm.onChange(() => refreshCount++);
  await vm.signOut();
  assert.ok(refreshCount >= 1);
});

test("event bus triggers refresh", async () => {
  let refreshed = false;
  authService.getActiveAccount = async () => ({ id: "a", email: "a" });
  authService.listAccounts = async () => [{ id: "a", email: "a" }];
  const vm = createVM();
  vm.onChange(() => { refreshed = true; });
  await vm.refresh();
  refreshed = false;
  await subscribers[window.WAT_APP_AUTH.AUTH_EVENTS.SIGNED_IN]?.();
  assert.equal(refreshed, true);
});

test("deleteAccount invokes service", async () => {
  let deleted = null;
  authService.deleteAccount = async (email) => { deleted = email; };
  const vm = createVM();
  await vm.deleteAccount("bye@example.com");
  assert.equal(deleted, "bye@example.com");
});

