(() => {
  "use strict";

  const ns = window.WAT_APP_PROFILE || (window.WAT_APP_PROFILE = {});

  const PROFILE_EVENTS = {
    USER_UPDATED: "profile:user-updated",
    CONTACT_UPDATED: "profile:contact-updated",
    CONTACT_REMOVED: "profile:contact-removed"
  };

  ns.PROFILE_EVENTS = ns.PROFILE_EVENTS || PROFILE_EVENTS;
})();
