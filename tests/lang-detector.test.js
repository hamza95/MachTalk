const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

beforeEach(() => {
  global.window = {};
  delete require.cache[require.resolve("../src/shared/lang/detector.js")];
});

test("detect identifies Spanish when accented chars present", () => {
  require("../src/shared/lang/detector.js");
  const { createLangDetector } = global.window.WAT_SHARED;
  const detector = createLangDetector();
  const result = detector.detect("Hola, cómo estás?");
  assert.equal(result.lang, "es");
  assert.ok(result.conf > 0.6);
});

test("detect identifies English for basic phrase", () => {
  require("../src/shared/lang/detector.js");
  const { createLangDetector } = global.window.WAT_SHARED;
  const detector = createLangDetector();
  const result = detector.detect("Hello there, how are you doing today?");
  assert.equal(result.lang, "en");
});

test("isProbablyEnglish uses detector", () => {
  require("../src/shared/lang/detector.js");
  const { createLangDetector } = global.window.WAT_SHARED;
  const detector = createLangDetector();
  assert.equal(detector.isProbablyEnglish("Hello there"), true);
  assert.equal(detector.isProbablyEnglish("Esto es español"), false);
});
