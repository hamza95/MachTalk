(function () {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.type !== "TRANSLATE_CURRENT_MESSAGE") return;
      (async () => {
        try {
          const { findComposer, getComposerText } = window.WAT_HELPERS || {};
          const ce = findComposer && findComposer();
          if (!ce) { alert("⚠️ No se encontró el input de WhatsApp."); return sendResponse?.({ ok:false }); }
          const text = getComposerText ? getComposerText(ce).trim() : (ce.innerText || "").trim();
          if (!text) { alert("⚠️ No message to translate."); return sendResponse?.({ ok:false }); }
  
          showLoadingOverlay();
          const tr = await fetchTranslation(text); // autodirección en translator.js
          removeLoadingOverlay();
          showTranslationOverlay(text, tr);
          sendResponse?.({ ok: true });
        } catch (e) {
          console.error("[cmd] error:", e);
          removeLoadingOverlay();
          sendResponse?.({ ok:false });
        }
      })();
      return true;
    });
  })();
  