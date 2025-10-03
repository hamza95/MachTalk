(() => {
  "use strict";

  const ns = window.WAT_DOMAIN_PROFILE || (window.WAT_DOMAIN_PROFILE = {});

  function normalize(value, fallback = "") {
    return (value === undefined || value === null) ? fallback : String(value).trim();
  }

  function createContactProfile({ lang, country, relation, notes } = {}) {
    const language = normalize(lang || "en", "en").toLowerCase();
    const countryCode = normalize(country || "auto", "auto").toUpperCase();
    const relationName = normalize(relation || "Friend", "Friend");
    const note = normalize(notes, "");

    return Object.freeze({
      lang: language,
      country: countryCode,
      relation: relationName,
      notes: note,
      toJSON: () => ({ lang: language, country: countryCode, relation: relationName, notes: note })
    });
  }

  ns.createContactProfile = ns.createContactProfile || createContactProfile;
})();
