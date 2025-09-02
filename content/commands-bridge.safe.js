// content/commands-bridge.js
(function () {
    "use strict";
  
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.type !== "TRANSLATE_CURRENT_MESSAGE") return;
  
      (async () => {
        try {
          await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });
  
          const { findComposer, getComposerText } = window.WAT_HELPERS || {};
          const ce = findComposer && findComposer();
          if (!ce) { alert("⚠️ No se encontró el input de WhatsApp."); return sendResponse?.({ ok: false }); }
  
          const text = getComposerText ? getComposerText(ce).trim() : (ce.innerText || "").trim();
          if (!text) { alert("⚠️ No message to translate."); return sendResponse?.({ ok: false }); }
  
          showLoadingOverlay();
          const best = await window.WAT_TR?.fetchBest?.(text);
          removeLoadingOverlay();
  
          // on-demand: 2 más
          const onMore = async () => await window.WAT_TR?.fetchMore?.(text, best);
  
          showTranslationOverlay(text, best, { onMore });
          sendResponse?.({ ok: true });
        } catch (e) {
          console.error("[cmd] error:", e);
          removeLoadingOverlay();
          sendResponse?.({ ok: false });
        }
      })();
  
      return true;
    });
  })();
  