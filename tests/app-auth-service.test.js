const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let events = [];

beforeEach(() => {
  global.window = {};
  events = [];
  delete require.cache[require.resolve("../src/domain/auth/api-token.js")];
  delete require.cache[require.resolve("../src/domain/auth/user-account.js")];
  delete require.cache[require.resolve("../src/app/auth/auth-events.js")];
  delete require.cache[require.resolve("../src/app/auth/auth-service.js")];
});

function createService(opts = {}) {
  require("../src/domain/auth/api-token.js");
  require("../src/domain/auth/user-account.js");
  require("../src/app/auth/auth-events.js");
  require("../src/app/auth/auth-service.js");

  const { createAuthService } = global.window.WAT_APP_AUTH;
  const repo = opts.repository || {
    upsertAccount: async ({ email, apiToken }) => ({ id: email, email, token: { toString: () => apiToken, masked: "***" } }),
    setCurrentAccount: async () => {},
    switchAccount: async (email) => ({ id: email, email, token: { toString: () => "token" } }),
    deleteAccount: async () => true,
    getActiveAccount: async () => ({ id: "me@example.com", email: "me@example.com", token: { toString: () => "tok" } }),
    listAccounts: async () => [{ id: "me@example.com", email: "me@example.com", token: { toString: () => "tok" } }]
  };
  const bus = {
    publish: (type, payload) => events.push({ type, payload })
  };
  const logger = opts.logger || { info() {}, error() {}, warn() {} };
  return createAuthService({ repository: repo, eventBus: bus, logger, tokenProvider: opts.tokenProvider });
}

test("signIn uses tokenProvider when token missing", async () => {
  const tokenProvider = async () => "from-provider";
  const service = createService({ tokenProvider });
  await service.signIn({ email: "user@example.com" });

  assert.equal(events.at(-1).type, global.window.WAT_APP_AUTH.AUTH_EVENTS.SIGNED_IN);
});

test("signOut clears current user and emits event", async () => {
  const repo = {
    upsertAccount: async () => ({ id: "user", email: "user", token: { toString: () => "tok" } }),
    setCurrentAccount: async () => {},
    switchAccount: async () => ({ id: "user", email: "user", token: { toString: () => "tok" } }),
    deleteAccount: async () => true,
    getActiveAccount: async () => null,
    listAccounts: async () => []
  };
  const service = createService({ repository: repo });
  await service.signOut();
  assert.equal(events.at(-1).type, global.window.WAT_APP_AUTH.AUTH_EVENTS.SIGNED_OUT);
});

test("switchAccount publishes event", async () => {
  const service = createService();
  await service.switchAccount("other@example.com");
  assert.equal(events.at(-1).type, global.window.WAT_APP_AUTH.AUTH_EVENTS.ACCOUNT_SWITCHED);
});

test("deleteAccount publishes event when removed", async () => {
  let deletedEmail = null;
  const service = createService({
    repository: {
      upsertAccount: async () => ({}),
      setCurrentAccount: async () => {},
      switchAccount: async () => ({}),
      deleteAccount: async (email) => { deletedEmail = email; return true; },
      getActiveAccount: async () => null,
      listAccounts: async () => []
    }
  });
  await service.deleteAccount("bye@example.com");
  assert.equal(deletedEmail, "bye@example.com");
  assert.equal(events.at(-1).type, global.window.WAT_APP_AUTH.AUTH_EVENTS.ACCOUNT_DELETED);
});
