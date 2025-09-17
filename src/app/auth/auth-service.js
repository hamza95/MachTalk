(() => {
  "use strict";

  const ns = window.WAT_APP_AUTH || (window.WAT_APP_AUTH = {});
  const AUTH_EVENTS = ns.AUTH_EVENTS;
  const makeError = window.WAT_DOMAIN_AUTH?.createAuthError;
  const normalizeEmail = window.WAT_DOMAIN_AUTH?.normalizeEmail;

  function createAuthService({ repository, eventBus, logger, tokenProvider }) {
    if (!repository) throw new Error("[WAT/auth-service] repository requerido");
    const bus = eventBus || { publish: () => {} };
    const log = logger || console;

    async function signIn({ email, token, displayName, credentials } = {}) {
      const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

      let finalToken = String(token || "").trim();
      if (!finalToken && typeof tokenProvider === "function") {
        try {
          finalToken = await tokenProvider({ email: id, credentials });
        } catch (err) {
          log.error("[WAT/auth-service] tokenProvider falló", err);
          throw makeError ? makeError("TOKEN_FETCH_FAILED", "No se pudo obtener token", err) : err;
        }
      }

      if (!finalToken) throw makeError ? makeError("TOKEN_INVALID", "Token requerido") : new Error("Token requerido");

      const account = await repository.upsertAccount({ email: id, displayName, token: finalToken });
      bus.publish?.(AUTH_EVENTS?.SIGNED_IN || "auth:signed-in", { account });
      return account;
    }

    async function signOut() {
      await repository.setCurrentAccount(null);
      bus.publish?.(AUTH_EVENTS?.SIGNED_OUT || "auth:signed-out", {});
    }

    async function switchAccount(email) {
      const account = await repository.switchAccount(email);
      bus.publish?.(AUTH_EVENTS?.ACCOUNT_SWITCHED || "auth:account-switched", { account });
      return account;
    }

    async function deleteAccount(email) {
      const ok = await repository.deleteAccount(email);
      if (ok) {
        bus.publish?.(AUTH_EVENTS?.ACCOUNT_DELETED || "auth:account-deleted", { email });
      }
      return ok;
    }

    async function getActiveAccount() {
      return await repository.getActiveAccount();
    }

    async function listAccounts() {
      return await repository.listAccounts();
    }

    return {
      signIn,
      signOut,
      switchAccount,
      deleteAccount,
      getActiveAccount,
      listAccounts
    };
  }

  ns.createAuthService = ns.createAuthService || createAuthService;
})();
