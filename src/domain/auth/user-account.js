(() => {
  "use strict";

  const ns = window.WAT_DOMAIN_AUTH || (window.WAT_DOMAIN_AUTH = {});

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function createUserAccount({ email, displayName, token, password, createdAt, updatedAt }) {
    const id = normalizeEmail(email);
    if (!id) {
      const err = new Error("Correo inválido");
      err.code = "EMAIL_INVALID";
      throw err;
    }
    if (!token || typeof token.toString !== "function") {
      const err = new Error("Token inválido");
      err.code = "TOKEN_INVALID";
      throw err;
    }
    const now = Date.now();
    const created = createdAt || now;
    const updated = updatedAt || now;
    const name = String(displayName || email || id).trim();
    return Object.freeze({
      id,
      email: id,
      displayName: name,
      token,
      password,
      createdAt: created,
      updatedAt: updated,
      maskToken: () => (token.masked || ""),
      toJSON: () => ({
        id,
        email: id,
        displayName: name,
        token: token.toString(),
        password: password ? "[HIDDEN]" : undefined,
        createdAt: created,
        updatedAt: updated
      })
    });
  }

  ns.createUserAccount = ns.createUserAccount || createUserAccount;
  ns.normalizeEmail = ns.normalizeEmail || normalizeEmail;
})();
