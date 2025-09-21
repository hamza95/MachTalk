(() => {
  "use strict";

  const ns = window.WAT_INFRA_AUTH || (window.WAT_INFRA_AUTH = {});

  function createAuthRepository({ storageRepo, createUserAccount, createApiToken, logger }) {
    if (!storageRepo) throw new Error("[WAT/auth-repo] storageRepo requerido");
    const log = logger || console;

    function normalizeState(state) {
      const base = state && typeof state === "object" ? state : {};
      const users = base.users && typeof base.users === "object" ? base.users : {};
      const currentUserId = typeof base.currentUserId === "string" ? base.currentUserId : null;
      return { currentUserId, users };
    }

    async function readState() {
      const raw = await storageRepo.read();
      return normalizeState(raw);
    }

    async function writeState(next) {
      await storageRepo.write(next);
      return readState();
    }

    async function getActiveAccount() {
      const state = await readState();
      if (!state.currentUserId) return null;
      const entry = state.users[state.currentUserId];
      if (!entry) return null;
      try {
        return createUserFromEntry(entry);
      } catch (err) {
        log.error("[WAT/auth-repo] Entrada inválida", err);
        return null;
      }
    }

    function createUserFromEntry(entry) {
      return createUserAccount({
        email: entry.email,
        displayName: entry.displayName,
        token: createApiToken(entry.token),
        password: entry.password,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt
      });
    }

    async function upsertAccount({ email, displayName, token, password }) {
      const state = await readState();
      const account = createUserAccount({ email, displayName, token: createApiToken(token), password });
      state.users[account.id] = {
        email: account.email,
        displayName: account.displayName,
        token: account.token.toString(),
        password: password,
        createdAt: account.createdAt,
        updatedAt: Date.now()
      };
      state.currentUserId = account.id;
      await writeState(state);
      return account;
    }

    async function switchAccount(email) {
      const state = await readState();
      const id = window.WAT_DOMAIN_AUTH?.normalizeEmail ? window.WAT_DOMAIN_AUTH.normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id || !state.users[id]) throw new Error("Usuario no encontrado");
      state.currentUserId = id;
      await writeState(state);
      return createUserFromEntry(state.users[id]);
    }

    async function deleteAccount(email) {
      const state = await readState();
      const id = window.WAT_DOMAIN_AUTH?.normalizeEmail ? window.WAT_DOMAIN_AUTH.normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id || !state.users[id]) return false;
      delete state.users[id];
      if (state.currentUserId === id) {
        state.currentUserId = Object.keys(state.users)[0] || null;
      }
      await writeState(state);
      return true;
    }

    async function setCurrentAccount(email) {
      const state = await readState();
      const id = email ? (window.WAT_DOMAIN_AUTH?.normalizeEmail ? window.WAT_DOMAIN_AUTH.normalizeEmail(email) : String(email || "").trim().toLowerCase()) : null;
      
      log.info("[WAT/auth-repo] setCurrentAccount", { 
        email, 
        id, 
        hasUser: id ? !!state.users[id] : false,
        availableUsers: Object.keys(state.users)
      });
      
      if (id && !state.users[id]) throw new Error("Usuario no encontrado");
      state.currentUserId = id;
      await writeState(state);
      if (!id) return null;
      return createUserFromEntry(state.users[id]);
    }

    async function listAccounts() {
      const state = await readState();
      return Object.keys(state.users).map((id) => {
        const entry = state.users[id];
        try {
          return createUserFromEntry(entry);
        } catch (err) {
          log.error("[WAT/auth-repo] No se pudo mapear usuario", err);
          return null;
        }
      }).filter(Boolean);
    }

    async function clear() {
      await storageRepo.remove();
    }

    return {
      readState,
      writeState,
      getActiveAccount,
      upsertAccount,
      switchAccount,
      setCurrentAccount,
      deleteAccount,
      listAccounts,
      clear
    };
  }

  ns.createAuthRepository = ns.createAuthRepository || createAuthRepository;
})();
