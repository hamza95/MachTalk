const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let calls;

beforeEach(() => {
  global.window = {};
  calls = [];
  global.sessionStorage = {
    _data: {},
    getItem(key) { return this._data[key] || null; },
    setItem(key, value) { this._data[key] = value; },
    removeItem(key) { delete this._data[key]; }
  };
  delete require.cache[require.resolve("../src/app/translation/history-translation-service.js")];
});

function createService(adapter) {
  require("../src/app/translation/history-translation-service.js");
  const { createHistoryTranslationService } = global.window.WAT_APP_TRANSLATION;
  return createHistoryTranslationService({
    adapter,
    logger: { warn() {}, error() {}, info() {} }
  });
}

test("translateOneLine caches results in memory", async () => {
  const adapter = {
    translateHistory: async ({ text }) => {
      calls.push(text);
      return `one:${text}`;
    }
  };
  const service = createService(adapter);
  const out1 = await service.translateOneLine("hola");
  const out2 = await service.translateOneLine("hola");
  assert.equal(out1, "one:hola");
  assert.equal(out2, "one:hola");
  assert.equal(calls.length, 1);
});

test("translatePreserveLines stores result in session cache", async () => {
  const adapter = {
    translateHistory: async ({ text, mode }) => {
      calls.push({ text, mode });
      return `${mode}:${text}`;
    }
  };
  const service = createService(adapter);
  const first = await service.translatePreserveLines("line1\nline2");
  assert.equal(first, "lines:line1\nline2");
  // New instance should reuse session cache
  const otherService = createService(adapter);
  const second = await otherService.translatePreserveLines("line1\nline2");
  assert.equal(second, "lines:line1\nline2");
  assert.equal(calls.length, 1);
});

test("translateAuto chooses mode based on line breaks", async () => {
  const adapter = {
    translateHistory: async ({ text, mode }) => `${mode}:${text}`
  };
  const service = createService(adapter);
  const one = await service.translateAuto("hola", "en");
  const lines = await service.translateAuto("uno\ndos", "en");
  assert.equal(one, "one:hola");
  assert.equal(lines, "lines:uno\ndos");
});
