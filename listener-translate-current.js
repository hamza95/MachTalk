function detectAndTranslateHotkey() {
    document.addEventListener("keydown", async (e) => {
      const modifier = navigator.platform.toLowerCase().includes("mac")
        ? e.metaKey   // Cmd en Mac
        : e.ctrlKey;  // Ctrl en Win/Linux
  
      const isY = e.key.toLowerCase() === "y";
  
      // Atajo: Cmd+Shift+Y (Mac) / Ctrl+Shift+Y (Win/Linux)
      if (modifier && e.shiftKey && isY) {
        e.preventDefault();
        e.stopPropagation();
  
        // Buscar el input visible de WhatsApp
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
  
        if (isEnglish(message)) {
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
  
  detectAndTranslateHotkey();
  