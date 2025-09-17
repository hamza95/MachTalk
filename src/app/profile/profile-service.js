(() => {
  "use strict";

  const ns = window.WAT_APP_PROFILE || (window.WAT_APP_PROFILE = {});
  const PROFILE_EVENTS = ns.PROFILE_EVENTS;
  function createProfileService({ repository, eventBus, logger }) {
    if (!repository) throw new Error("[WAT/profile-service] repository requerido");
    const bus = eventBus || { publish: () => {} };
    const log = logger || console;

    async function getUserProfile() {
      return await repository.getUserProfile();
    }

    async function updateUserProfile(patch) {
      const profile = await repository.saveUserProfile(patch);
      bus.publish?.(PROFILE_EVENTS?.USER_UPDATED || "profile:user-updated", { profile });
      return profile;
    }

    async function getContactProfile(chatKey) {
      return await repository.getContactProfile(chatKey);
    }

    async function setContactProfile(chatKey, data) {
      const profile = await repository.setContactProfile(chatKey, data);
      bus.publish?.(PROFILE_EVENTS?.CONTACT_UPDATED || "profile:contact-updated", { chatKey, profile });
      return profile;
    }

    async function removeContactProfile(chatKey) {
      const removed = await repository.removeContactProfile(chatKey);
      if (removed) {
        bus.publish?.(PROFILE_EVENTS?.CONTACT_REMOVED || "profile:contact-removed", { chatKey });
      }
      return removed;
    }

    async function listContactProfiles() {
      return await repository.getContactProfiles();
    }

    function resolveUiLang(profile) {
      const lang = String(profile?.lang || profile?.native_lang || "es").toLowerCase();
      return lang.startsWith("en") ? "en" : "es";
    }

    const LABELS = {
      en: {
        yourProfile: "Your profile",
        nativeLang: "Native language",
        countryIso: "Country (ISO) or “auto”",
        about: "About me (optional)",
        contactConfig: "Configure contact",
        regionIso: "Region (ISO or \"auto\")",
        relation: "Relationship",
        notes: "Notes (optional)",
        cancel: "Cancel",
        close: "Close",
        save: "Save",
        saving: "Saving…",
        saved: "✓ Saved",
        note: "Saving preferences by visible name for this chat.",
        contactLanguage: "Contact language",
        aboutPlaceholder: "Brief description",
        contactNotesPlaceholder: "e.g., informal tone, US slang"
      },
      es: {
        yourProfile: "Tu perfil",
        nativeLang: "Idioma nativo",
        countryIso: "País (ISO) o “auto”",
        about: "Sobre mí (opcional)",
        contactConfig: "Configurar contacto",
        regionIso: "Región (ISO o “auto”)",
        relation: "Relación",
        notes: "Notas (opcional)",
        cancel: "Cancelar",
        close: "Cerrar",
        save: "Guardar",
        saving: "Guardando…",
        saved: "✓ Guardado",
        note: "Guardaremos esta preferencia asociada al nombre visible del chat.",
        contactLanguage: "Idioma del contacto",
        aboutPlaceholder: "Breve descripción",
        contactNotesPlaceholder: "Ej: trato informal, modismos CR, etc."
      }
    };

    function translate(lang, key) {
      const scope = LABELS[lang] || LABELS.es;
      return scope[key] || key;
    }

    async function currentUiLang() {
      const profile = await getUserProfile();
      return resolveUiLang(profile);
    }

    return {
      getUserProfile,
      updateUserProfile,
      getContactProfile,
      setContactProfile,
      removeContactProfile,
      listContactProfiles,
      currentUiLang,
      resolveUiLang,
      translate
    };
  }

  ns.createProfileService = ns.createProfileService || createProfileService;
})();
