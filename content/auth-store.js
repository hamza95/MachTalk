// Persistencia y helpers para el token por usuario.
(() => {
  "use strict";

  const TAG = "[WAT/auth]";
  const STORAGE_KEY = "WAT_AUTH_STATE_V1";

  const listeners = new Set();

  const stget = (key) => new Promise((resolve) => {
    try {
      chrome.storage.local.get(key, (res) => resolve(res || {}));
    } catch (err) {
      console.error(TAG, "get error", err);
      resolve({});
    }
  });

  const stset = (obj) => new Promise((resolve, reject) => {
    try {
      chrome.storage.local.set(obj, () => {
        const err = chrome.runtime?.lastError;
        if (err) {
          console.error(TAG, "set error", err);
          reject(err);
          return;
        }
        resolve(true);
      });
    } catch (err) {
      reject(err);
    }
  });

  function emptyState() {
    return { currentUserId: null, users: {} };
  }

  async function loadState() {
    const raw = await stget(STORAGE_KEY);
    const state = raw?.[STORAGE_KEY];
    if (!state || typeof state !== "object") return emptyState();
    if (!state.users || typeof state.users !== "object") state.users = {};
    if (!("currentUserId" in state)) state.currentUserId = null;
    return state;
  }

  async function saveState(state) {
    const snapshot = {
      currentUserId: state.currentUserId || null,
      users: state.users && typeof state.users === "object" ? state.users : {}
    };
    await stset({ [STORAGE_KEY]: snapshot });
    broadcast(snapshot);
    return snapshot;
  }

  function broadcast(state) {
    for (const cb of [...listeners]) {
      try { cb(state); }
      catch (err) { console.error(TAG, "listener error", err); }
    }
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  async function getActiveUser() {
    const state = await loadState();
    const id = state.currentUserId;
    if (!id) return null;
    const user = state.users?.[id];
    if (!user) return null;
    return { id, ...user };
  }

  async function getActiveToken() {
    const user = await getActiveUser();
    return user?.apiToken || "";
  }

  async function listUsers() {
    const state = await loadState();
    return Object.keys(state.users || {}).map((id) => ({ id, ...state.users[id] }));
  }

  async function login({ email, apiToken, displayName }) {
    const state = await loadState();
    const id = normalizeEmail(email);
    if (!id) throw new Error("Ingresa un correo válido");
    const token = String(apiToken || "").trim();
    if (!token) throw new Error("Ingresa un token válido");
    const now = Date.now();
    const prev = state.users?.[id] || {};
    state.users[id] = {
      email: id,
      displayName: displayName || prev.displayName || id,
      apiToken: token,
      createdAt: prev.createdAt || now,
      updatedAt: now
    };
    state.currentUserId = id;
    await saveState(state);
    return { id, ...state.users[id] };
  }

  async function logout() {
    const state = await loadState();
    state.currentUserId = null;
    await saveState(state);
    return true;
  }

  async function switchUser(email) {
    const state = await loadState();
    const id = normalizeEmail(email);
    if (!id) throw new Error("Correo inválido");
    if (!state.users?.[id]) throw new Error("Usuario no encontrado");
    state.currentUserId = id;
    await saveState(state);
    return { id, ...state.users[id] };
  }

  async function deleteUser(email) {
    const state = await loadState();
    const id = normalizeEmail(email);
    if (!id) return false;
    if (!state.users?.[id]) return false;
    delete state.users[id];
    if (state.currentUserId === id) {
      const ids = Object.keys(state.users);
      state.currentUserId = ids.length ? ids[0] : null;
    }
    await saveState(state);
    return true;
  }

  function onChange(cb) {
    if (typeof cb === "function") listeners.add(cb);
    return () => listeners.delete(cb);
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (!Object.prototype.hasOwnProperty.call(changes || {}, STORAGE_KEY)) return;
    // sync listeners with latest persisted value
    loadState().then(broadcast).catch((err) => console.error(TAG, "sync error", err));
  });

  window.WAT_AUTH = {
    loadState,
    getActiveUser,
    getActiveToken,
    listUsers,
    login,
    logout,
    switchUser,
    deleteUser,
    onChange
  };
})();
