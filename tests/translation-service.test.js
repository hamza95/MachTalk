const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

beforeEach(() => {
  global.window = {};
  delete require.cache[require.resolve("../src/domain/translation/translation-intent.js")];
  delete require.cache[require.resolve("../src/app/translation/translation-service.js")];
});

function createService(adapterOverrides = {}) {
  require("../src/domain/translation/translation-intent.js");
  require("../src/app/translation/translation-service.js");
  const { createTranslationService } = global.window.WAT_APP_TRANSLATION;

  const adapter = {
    translate: async ({ text, targetLang }) => `${text}|${targetLang}`,
    translateMore: async ({ text }) => `more:${text}`,
    ...adapterOverrides
  };

  return createTranslationService({ adapter, logger: { error() {}, warn() {}, info() {} } });
}

test("translateStandard delegates to adapter", async () => {
  const service = createService();
  const result = await service.translateStandard({ text: "Hola", targetLang: "en" });
  assert.equal(result, "Hola|en");
});

test("translateExtended uses translateMore", async () => {
  const service = createService();
  const result = await service.translateExtended({ text: "Hola" });
  assert.equal(result, "more:Hola");
});

test("translateAuto falls back to translateStandard when translateAuto missing", async () => {
  const adapter = {
    translate: async ({ text, targetLang }) => `${text}:${targetLang}`
  };
  const service = createService(adapter);
  const result = await service.translateAuto({ text: "Hola", targetLang: "en" });
  assert.equal(result, "Hola:en");
});
