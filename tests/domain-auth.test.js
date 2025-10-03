const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

beforeEach(() => {
  global.window = {};
  delete require.cache[require.resolve("../src/domain/auth/api-token.js")];
  delete require.cache[require.resolve("../src/domain/auth/user-account.js")];
});

test("createApiToken trims input and masks value", () => {
  require("../src/domain/auth/api-token.js");
  const { createApiToken } = global.window.WAT_DOMAIN_AUTH;

  const token = createApiToken("  sk-abc123  ");
  assert.equal(token.value, "sk-abc123");
  assert.equal(token.toString(), "sk-abc123");
  assert.equal(token.masked.endsWith("c123"), true);
});

test("createApiToken throws when empty", () => {
  require("../src/domain/auth/api-token.js");
  const { createApiToken } = global.window.WAT_DOMAIN_AUTH;
  assert.throws(() => createApiToken("   "), /Token vacío/);
});

test("createUserAccount normalizes email and token", () => {
  require("../src/domain/auth/api-token.js");
  require("../src/domain/auth/user-account.js");
  const { createApiToken } = global.window.WAT_DOMAIN_AUTH;
  const { createUserAccount } = global.window.WAT_DOMAIN_AUTH;

  const account = createUserAccount({
    email: "USER@Example.com ",
    displayName: "User",
    token: createApiToken("sk-xyz")
  });

  assert.equal(account.id, "user@example.com");
  assert.equal(account.email, "user@example.com");
  assert.equal(account.displayName, "User");
  assert.equal(account.token.toString(), "sk-xyz");
  assert.deepEqual(account.toJSON(), {
    id: "user@example.com",
    email: "user@example.com",
    displayName: "User",
    token: "sk-xyz",
    createdAt: account.createdAt,
    updatedAt: account.updatedAt
  });
  assert.ok(typeof account.createdAt === "number");
});
