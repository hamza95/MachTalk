const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let listener;
let composer;
let uiCalls;
let responses;

beforeEach(() => {
  global.alert = () => {};
  composer = { innerText: "hola" };
  uiCalls = [];
  responses = [];

  global.chrome = {
    runtime: {
      onMessage: {
        addListener(cb) {
          listener = cb;
        }
      }
    }
  };

  const helpers = {
    findComposer: () => composer,
    getComposerText: () => composer.innerText,
    focusComposer: () => {}
  };

  const translationService = {
    translateAuto: async ({ text }) => `translated:${text}`
  };

  global.window = {
    WAT_CONTACT: { ensureForActiveChat: async () => {} },
    WAT: {
      translation: translationService,
      ui: {
        showLoadingOverlay: () => uiCalls.push("show"),
        removeLoadingOverlay: () => uiCalls.push("hide"),
        showTranslationOverlay: (orig, tr) => uiCalls.push([orig, tr])
      },
      resolve(token) {
        if (token === "ComposerHelpers") return helpers;
        if (token === "TranslationService") return translationService;
        throw new Error("unknown token " + token);
      }
    }
  };

  delete require.cache[require.resolve("../src/interface/content/commands/message-command-listener.js")];
  require("../src/interface/content/commands/message-command-listener.js");
});

test("message listener translates and responds ok", async () => {
  await new Promise((resolve) => {
    listener({ type: "TRANSLATE_CURRENT_MESSAGE" }, {}, (resp) => { responses.push(resp); resolve(); });
  });
  assert.deepEqual(responses.at(-1), { ok: true });
  assert.deepEqual(uiCalls, ["show", "hide", ["hola", "translated:hola"]]);
});

test("message listener handles missing composer", async () => {
  composer = null;
  await new Promise((resolve) => {
    listener({ type: "TRANSLATE_CURRENT_MESSAGE" }, {}, (resp) => { responses.push(resp); resolve(); });
  });
  assert.equal(responses.at(-1).ok, false);
});

test("message listener reports translation errors", async () => {
  window.WAT.translation = { translateAuto: () => { throw new Error("fail"); } };
  const originalError = console.error;
  console.error = () => {};
  await new Promise((resolve) => {
    listener({ type: "TRANSLATE_CURRENT_MESSAGE" }, {}, (resp) => { responses.push(resp); resolve(); });
  });
  console.error = originalError;
  assert.equal(responses.at(-1).ok, false);
});
