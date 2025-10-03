(() => {
  "use strict";

  const ns = window.WAT_DOMAIN_AUTH || (window.WAT_DOMAIN_AUTH = {});

  function createAuthError(code, message, cause) {
    const err = new Error(message || code || "Auth error");
    err.code = code || "AUTH_ERROR";
    if (cause) err.cause = cause;
    return err;
  }

  ns.createAuthError = ns.createAuthError || createAuthError;
})();
