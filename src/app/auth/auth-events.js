(() => {
  "use strict";

  const ns = window.WAT_APP_AUTH || (window.WAT_APP_AUTH = {});

  const AUTH_EVENTS = {
    SIGNED_IN: "auth:signed-in",
    SIGNED_UP: "auth:signed-up",
    SIGNED_OUT: "auth:signed-out",
    ACCOUNT_SWITCHED: "auth:account-switched",
    ACCOUNT_DELETED: "auth:account-deleted"
  };

  ns.AUTH_EVENTS = ns.AUTH_EVENTS || AUTH_EVENTS;
})();
