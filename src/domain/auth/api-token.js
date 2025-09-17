(() => {
  "use strict";

  const ns = window.WAT_DOMAIN_AUTH || (window.WAT_DOMAIN_AUTH = {});

  function normalize(input) {
    return String(input || "").trim();
  }

  function mask(value) {
    if (!value) return "";
    const visible = value.slice(-4);
    return `••••${visible}`;
  }

  function createApiToken(raw) {
    const value = normalize(raw);
    if (!value) {
      const err = new Error("Token vacío");
      err.code = "TOKEN_EMPTY";
      throw err;
    }
    return Object.freeze({
      value,
      masked: mask(value),
      toString: () => value
    });
  }

  ns.createApiToken = ns.createApiToken || createApiToken;
})();
