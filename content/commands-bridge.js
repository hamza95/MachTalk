// content/commands-bridge.js
(function () {
  "use strict";

  function userFriendlyError(e) {
    const msg = (e && (e.message || e.toString())) || "Unknown error";
    if (/NO_API_KEY/.test(msg)) {
      return "⚠️ Falta la API Key. Ponla en translator.js (HARDCODED_API_KEY) o en el popup.";
    }
    if (/HTTP_401/i.test(msg)) return "⚠️ API Key inválida (401). Revisa la clave.";
    if (/HTTP_403/i.test(msg)) return "⚠️ Acceso denegado (403). Revisa permisos/billing del modelo.";
    if (/timeout/i.test(msg))  return "⏳ La solicitud tardó demasiado. Inténtalo de nuevo.";
    return "⚠️ Error al traducir: " + msg;
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== "TRANSLATE_CURRENT_MESSAGE") return;

    (async () => {
      try {
        // Onboarding por chat si falta ANTES de traducir el composer
        await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });

        const helpers = (() => {
          try {
            return window.WAT?.resolve ? window.WAT.resolve("ComposerHelpers") : null;
          } catch (err) {
            console.error("[cmd] ComposerHelpers no disponible", err);
            return null;
          }
        })() || {};
        const ce = helpers.findComposer?.();
        if (!ce) { alert("⚠️ No se encontró el input de WhatsApp."); return sendResponse?.({ ok: false }); }

        const text = helpers.getComposerText ? helpers.getComposerText(ce).trim() : (ce.innerText || "").trim();
        if (!text) { alert("⚠️ No message to translate."); return sendResponse?.({ ok: false }); }

        showLoadingOverlay();
        let tr;
        try {
          let service = window.WAT?.translation;
          if ((!service || !service.translateAuto) && window.WAT?.resolve) {
            try { service = window.WAT.resolve("TranslationService"); }
            catch (err) { console.error("[cmd] TranslationService no disponible", err); }
          }
          if (service?.translateAuto) {
            tr = await service.translateAuto({ text });
          } else if (service?.translate) {
            tr = await service.translate({ text });
          } else {
            throw new Error("TranslationService no disponible");
          }
        } catch (e) {
          removeLoadingOverlay();
          alert(userFriendlyError(e));
          console.error("[cmd] translate error:", e);
          return sendResponse?.({ ok: false });
        }
        removeLoadingOverlay();

        if (!tr || !String(tr).trim()) {
          alert("⚠️ No se obtuvo una traducción.");
          return sendResponse?.({ ok:false });
        }

        showTranslationOverlay(text, tr);
        sendResponse?.({ ok: true });
      } catch (e) {
        console.error("[cmd] error:", e);
        removeLoadingOverlay();
        alert(userFriendlyError(e));
        sendResponse?.({ ok: false });
      }
    })();

    return true;
  });
})();
