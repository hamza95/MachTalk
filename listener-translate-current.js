(function () {
  "use strict";

  function initTranslateHotkeyListener() {
    document.addEventListener("keydown", async (e) => {
      const cmdOrCtrl = navigator.platform.toLowerCase().includes("mac")
        ? e.metaKey
        : e.ctrlKey;
      const isKeyY = e.key.toLowerCase() === "y";

      // Cmd+Shift+Y (Mac) / Ctrl+Shift+Y (Win/Linux)
      if (cmdOrCtrl && e.shiftKey && isKeyY) {
        e.preventDefault();
        e.stopPropagation();

        const textarea = document.querySelector('div[contenteditable="true"][data-tab]');
        if (!textarea) {
          alert("⚠️ No se encontró el input de WhatsApp.");
          return;
        }

        const message = textarea.innerText.trim();
        if (!message) {
          alert("⚠️ No message to translate.");
          return;
        }

        const isEnglish = window.WAT_HELPERS?.isProbablyEnglish;
        if (!isEnglish || isEnglish(message)) {
          showLoadingOverlay();
          try {
            const translation = await fetchTranslation(message);
            removeLoadingOverlay();
            showTranslationOverlay(message, translation, textarea);
          } catch (err) {
            console.error("❌ Translation error:", err);
            removeLoadingOverlay();
          }
        }
      }
    }, true);
  }

  initTranslateHotkeyListener();
})();

