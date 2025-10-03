const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let store;

beforeEach(() => {
  global.window = {};
  store = {};
  global.chrome = {
    storage: {
      onChanged: { addListener() {} }
    }
  };
});

test("storage repository read/write/merge/remove", async () => {
  require("../src/infra/storage/storage-repository.js");
  const { createStorageRepository } = global.window.WAT_STORAGE;

  const driver = {
    async get(key) { return store[key] ? { [key]: store[key] } : {}; },
    async set(obj) { store = { ...store, ...obj }; },
    async remove(key) { delete store[key]; }
  };

  const repo = createStorageRepository({ driver, namespace: "TEST", defaults: { foo: 1 } });
  const initial = await repo.read();
  assert.equal(initial.foo, 1);

  await repo.write({ foo: 2, bar: 3 });
  let afterWrite = await repo.read();
  assert.deepEqual(afterWrite, { foo: 2, bar: 3 });

  await repo.merge({ baz: 4 });
  let afterMerge = await repo.read();
  assert.deepEqual(afterMerge, { foo: 2, bar: 3, baz: 4 });

  await repo.remove();
  const afterRemove = await repo.read();
  assert.deepEqual(afterRemove, { foo: 1 });
});
