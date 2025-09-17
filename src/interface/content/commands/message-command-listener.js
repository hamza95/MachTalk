(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  function resolveHelpers() {
    try {
      if (root.resolve) {
        return root.resolve("ComposerHelpers");
      }
    } catch (err) {
      console.error("[WAT/commands] ComposerHelpers no disponible", err);
    }
    return null;
  }

  function resolveTranslationService() {
    try {
      if (root.translation?.translateAuto) return root.translation;
      if (root.resolve) return root.resolve("TranslationService");
    } catch (err) {
      console.error("[WAT/commands] TranslationService no disponible", err);
    }
    return null;
  }

  function resolveUI() {
    return root.ui || {};
  }

  function userFriendlyError(e) {
    const msg = (e && (e.message || e.toString())) || "Unknown error";
    if (/NO_API_KEY/.test(msg)) {
      return "⚠️ Falta la API Key. Configúrala en el popup.";
    }
    if (/HTTP_401/i.test(msg)) return "⚠️ API Key inválida (401). Revisa la clave.";
    if (/HTTP_403/i.test(msg)) return "⚠️ Acceso denegado (403). Revisa permisos/billing del modelo.";
    if (/timeout/i.test(msg)) return "⏳ La solicitud tardó demasiado. Inténtalo de nuevo.";
    return "⚠️ Error al traducir: " + msg;
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== "TRANSLATE_CURRENT_MESSAGE") return;

    (async () => {
      try {
        await root.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });

        const helpers = resolveHelpers();
        if (!helpers?.findComposer || !helpers.getComposerText) {
          alert("⚠️ Composer helpers no disponibles.");
          return sendResponse?.({ ok: false });
        }

        const composer = helpers.findComposer();
        if (!composer) {
          alert("⚠️ No se encontró el input de WhatsApp.");
          return sendResponse?.({ ok: false });
        }

        const text = helpers.getComposerText(composer).trim();
        if (!text) {
          alert("⚠️ No hay texto para traducir.");
          return sendResponse?.({ ok: false });
        }

        const ui = resolveUI();
        ui.showLoadingOverlay?.();

        let translation;
        try {
          const service = resolveTranslationService();
          if (!service?.translateAuto) throw new Error("TranslationService no disponible");
          translation = await service.translateAuto({ text });
        } catch (err) {
          ui.removeLoadingOverlay?.();
          alert(userFriendlyError(err));
          console.error("[WAT/commands] translate error", err);
          return sendResponse?.({ ok: false });
        }

        ui.removeLoadingOverlay?.();

        if (!translation || !String(translation).trim()) {
          alert("⚠️ No se obtuvo una traducción.");
          return sendResponse?.({ ok: false });
        }

        ui.showTranslationOverlay?.(text, translation);
        sendResponse?.({ ok: true });
      } catch (err) {
        console.error("[WAT/commands] error", err);
        resolveUI().removeLoadingOverlay?.();
        alert(userFriendlyError(err));
        sendResponse?.({ ok: false });
      }
    })();

    return true;
  });
})();
