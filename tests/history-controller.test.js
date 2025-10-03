const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

beforeEach(() => {
  global.window = {};
  delete require.cache[require.resolve("../src/app/translation/history-translation-service.js")];
});

function setup(controllerOptions = {}) {
  global.window.WAT = {
    resolve(token) {
      if (token === "HistoryTranslationService") {
        return controllerOptions.service;
      }
      throw new Error("unknown token");
    }
  };
  delete require.cache[require.resolve("../src/interface/content/history/history-controller.js")];
  require("../src/interface/content/history/history-controller.js");
  return global.window.WAT.translation && global.window.WAT.translation.history;
}

test("history controller exposes service methods", async () => {
  const calls = [];
  const mockService = {
    async translateOneLine(text) { calls.push(["one", text]); return `one:${text}`; },
    async translatePreserveLines(text) { calls.push(["lines", text]); return `lines:${text}`; },
    async translateAuto(text) { calls.push(["auto", text]); return `auto:${text}`; }
  }; 
  const historyApi = setup({ service: mockService });
  const one = await historyApi.translateOneLine("hola");
  const lines = await historyApi.translatePreserveLines("uno\ndos");
  const auto = await historyApi.translateAuto("text");
  assert.equal(one, "one:hola");
  assert.equal(lines, "lines:uno\ndos");
  assert.equal(auto, "auto:text");
  assert.deepEqual(calls, [ ["one","hola"], ["lines","uno\ndos"], ["auto","text"] ]);
});

test("history controller no-ops if service missing", () => {
  global.window.WAT = { resolve() { throw new Error("no service"); } };
  const originalError = console.error;
  console.error = () => {};
  delete require.cache[require.resolve("../src/interface/content/history/history-controller.js")];
  require("../src/interface/content/history/history-controller.js");
  console.error = originalError;
  assert.equal(global.window.WAT.translation?.history, undefined);
});
