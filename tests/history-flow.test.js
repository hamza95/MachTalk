const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

const HISTORY_FLOW_PATH = "../src/interface/content/history/history-flow.js";

const NODE_CONSTANTS = { TEXT_NODE: 3, ELEMENT_NODE: 1 };

beforeEach(() => {
  delete require.cache[require.resolve(HISTORY_FLOW_PATH)];
  global.window = {};
  global.document = undefined;
  global.chrome = undefined;
  global.Node = { ...NODE_CONSTANTS };
});

function createBubble(text) {
  const containerState = { value: text };
  const container = {
    attrs: Object.create(null),
    childNodes: [
      { nodeType: NODE_CONSTANTS.TEXT_NODE, textContent: text }
    ],
    closest: () => null,
    style: {},
    hasAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attrs, name); },
    setAttribute(name, value) { this.attrs[name] = value; },
    getAttribute(name) { return this.attrs[name]; },
    removeAttribute(name) { delete this.attrs[name]; },
    get innerText() { return containerState.value; },
    set innerText(val) { containerState.value = val; },
    get textContent() { return containerState.value; },
    set textContent(val) { containerState.value = val; }
  };

  const bubble = {
    classList: {
      contains(cls) { return cls === "message-in"; }
    },
    querySelectorAll(selector) {
      if (selector === ".selectable-text") return [container];
      return [];
    },
    querySelector(selector) {
      if (selector === ".message-in") return this;
      return null;
    },
    offsetParent: null,
    getBoundingClientRect: () => ({ top: 120, bottom: 200, left: 80, right: 200 }),
    style: {}
  };

  return { bubble, container };
}

function createDocument(bubble) {
  const headerNode = { innerText: "Chat" };

  const doc = {
    hidden: false,
    body: {
      children: [],
      appendChild(node) {
        this.children.push(node);
        node.isConnected = true;
        node.parentNode = this;
      },
      removeChild(node) {
        this.children = this.children.filter((child) => child !== node);
        node.isConnected = false;
        delete node.parentNode;
      },
      querySelectorAll(selector) {
        return doc.querySelectorAll(selector);
      }
    },
    addEventListener() {},
    removeEventListener() {},
    createElement(tag) {
      return {
        tagName: String(tag || "div").toUpperCase(),
        style: {},
        innerHTML: "",
        id: "",
        isConnected: false,
        children: [],
        addEventListener() {},
        appendChild(child) {
          this.children.push(child);
          child.parentNode = this;
          child.isConnected = true;
        },
        remove() {
          this.isConnected = false;
          delete this.parentNode;
        },
        replaceChildren() {
          this.children = [];
        }
      };
    },
    querySelector(selector) {
      if (selector === "header") return headerNode;
      if (selector === "[data-testid='conversation-panel']") return { nodeType: 1 };
      return null;
    },
    querySelectorAll(selector) {
      if (typeof selector === "string" && (selector.includes("message-in") || selector.includes("message-out") || selector.includes("msg-container"))) {
        return [bubble];
      }
      return [];
    }
  };

  doc.body.ownerDocument = doc;
  return doc;
}

class FakeMutationObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() {}
  disconnect() {}
}

function createResolveStub(map = {}, calls) {
  return (token) => {
    calls.push(token);
    if (!Object.prototype.hasOwnProperty.call(map, token)) {
      throw new Error(`Unexpected token: ${token}`);
    }
    const value = map[token];
    return typeof value === "function" ? value() : value;
  };
}

function withSilentConsole(fn) {
  const originalLog = console.log;
  const originalWarn = console.warn;
  console.log = () => {};
  console.warn = () => {};
  let result;
  try {
    result = fn();
  } catch (err) {
    console.log = originalLog;
    console.warn = originalWarn;
    throw err;
  }
  if (result && typeof result.then === "function") {
    return result.finally(() => {
      console.log = originalLog;
      console.warn = originalWarn;
    });
  }
  console.log = originalLog;
  console.warn = originalWarn;
  return result;
}

function setupFlow({
  profileGetter,
  resolveMap,
  contact,
  bubbleText = "Mensaje original",
  chromeMock
} = {}) {
  const { bubble } = createBubble(bubbleText);
  const doc = createDocument(bubble);

  global.window.document = doc;
  global.document = doc;
  doc.defaultView = global.window;

  global.window.WAT = {};
  global.window.WAT_INTERFACE = {};
  global.window.WAT_PROFILE = profileGetter
    ? { getUserProfile: profileGetter }
    : { getUserProfile: async () => null };

  const contactData = contact || { lang: "", country: "auto", relation: "", notes: "", userCountry: "auto" };
  global.window.WAT_CONTACT = {
    ensureForActiveChat: async () => contactData,
    getForActiveChat: async () => contactData
  };

  global.window.MutationObserver = FakeMutationObserver;
  global.MutationObserver = FakeMutationObserver;

  if (chromeMock !== undefined) {
    global.chrome = chromeMock;
    global.window.chrome = chromeMock;
  }

  const resolveCalls = [];
  global.window.WAT.resolve = createResolveStub(resolveMap, resolveCalls);

  const translationCalls = [];
  const translationService = {
    flow: null,
    setFlow(flow) {
      this.flow = flow;
    },
    async translatePreserveLines(text, targetLang, hints) {
      translationCalls.push({ text, targetLang, hints });
      if (this.flow) this.flow.stopAll("test");
      return `translated:${text}`;
    }
  };

  withSilentConsole(() => {
    require(HISTORY_FLOW_PATH);
  });

  const createHistoryFlow = global.window.WAT_INTERFACE.createHistoryFlow;
  const flow = createHistoryFlow({ translationService });
  translationService.setFlow(flow);

  return { flow, translationCalls, resolveCalls };
}

async function runFlow(options) {
  const context = setupFlow(options);
  await withSilentConsole(() => context.flow.startFlow());
  return context;
}

test("history flow usa el idioma definido en WAT_PROFILE", async () => {
  const { translationCalls, resolveCalls } = await runFlow({
    profileGetter: async () => ({ native_lang: "es", country: "mx" }),
    resolveMap: {}
  });

  assert.equal(translationCalls.length, 1);
  assert.equal(translationCalls[0].targetLang, "es");
  assert.equal(translationCalls[0].hints.userLang, "es");
  assert.deepEqual(resolveCalls, []);
});

test("history flow recurre a ProfileService cuando el perfil en ventana falla", async () => {
  const profileEntity = {
    toJSON: () => ({ native_lang: "en", country: "us" })
  };

  const { translationCalls, resolveCalls } = await runFlow({
    profileGetter: async () => { throw new Error("no profile"); },
    resolveMap: {
      ProfileService: {
        getUserProfile: async () => profileEntity
      }
    }
  });

  assert.equal(translationCalls.length, 1);
  assert.equal(translationCalls[0].targetLang, "en");
  assert.equal(translationCalls[0].hints.userLang, "en");
  assert.deepEqual(resolveCalls, ["ProfileService"]);
});

test("history flow usa UserProfileStorage como fallback", async () => {
  const { translationCalls, resolveCalls } = await runFlow({
    profileGetter: async () => null,
    resolveMap: {
      ProfileService: {
        getUserProfile: async () => null
      },
      UserProfileStorage: {
        read: async () => ({ native_lang: "fr", country: "fr" })
      }
    }
  });

  assert.equal(translationCalls.length, 1);
  assert.equal(translationCalls[0].targetLang, "fr");
  assert.equal(translationCalls[0].hints.userLang, "fr");
  assert.deepEqual(resolveCalls, ["ProfileService", "UserProfileStorage"]);
});

test("history flow recurre a chrome.storage cuando no hay perfil guardado", async () => {
  const chromeMock = {
    storage: {
      sync: {
        get(key, cb) {
          cb({ [key]: { targetLang: "it", userCountry: "it" } });
        }
      }
    }
  };

  const { translationCalls, resolveCalls } = await runFlow({
    profileGetter: async () => { throw new Error("no profile"); },
    resolveMap: {},
    chromeMock
  });

  assert.equal(translationCalls.length, 1);
  assert.equal(translationCalls[0].targetLang, "it");
  assert.equal(translationCalls[0].hints.userLang, "it");
  assert.deepEqual(resolveCalls, ["ProfileService", "UserProfileStorage"]);
});

test("history flow no fuerza idioma cuando se obtiene auto", async () => {
  const { translationCalls, resolveCalls } = await runFlow({
    profileGetter: async () => ({ native_lang: "auto", country: "br" }),
    resolveMap: {}
  });

  assert.equal(translationCalls.length, 1);
  assert.equal(translationCalls[0].targetLang, undefined);
  assert.equal(translationCalls[0].hints.userLang, "");
  assert.deepEqual(resolveCalls, []);
});
