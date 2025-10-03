(() => {
  "use strict";

  const ns = window.WAT_DOMAIN_PROFILE || (window.WAT_DOMAIN_PROFILE = {});

  const DEFAULT_LANG = "en";

  function normalize(value, fallback = "") {
    return (value === undefined || value === null) ? fallback : String(value).trim();
  }

  function createUserProfile({ native_lang, lang, country, about } = {}) {
    const language = normalize(native_lang || lang || DEFAULT_LANG, DEFAULT_LANG).toLowerCase();
    const countryCode = normalize(country || "auto", "auto").toUpperCase();
    const aboutText = normalize(about, "");

    return Object.freeze({
      native_lang: language,
      lang: language,
      country: countryCode,
      about: aboutText,
      toJSON: () => ({ native_lang: language, lang: language, country: countryCode, about: aboutText })
    });
  }

  ns.createUserProfile = ns.createUserProfile || createUserProfile;
})();
