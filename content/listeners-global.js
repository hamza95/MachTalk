function detectAndTranslateCtrlK() {
  document.addEventListener("keydown", async (e) => {
    if (e.key.toLowerCase() === "k" && e.ctrlKey) {
      e.preventDefault();
      const selection = window.getSelection();
      let message = selection.toString().trim();

      if (!message) {
        const node = selection.anchorNode?.nodeType === 3 ? selection.anchorNode.parentElement : selection.anchorNode;
        const messageContainer = node?.closest('div.copyable-text');
        message = messageContainer?.innerText.trim() || "";
      }

      if (!message) {
        alert("⚠️ No message selected.");
        return;
      }

      if (isEnglish(message)) {
        showLoadingOverlay();
        try {
          const translation = await fetchTranslation(message);
          removeLoadingOverlay();
          showTranslationOverlay(message, translation);
        } catch (err) {
          console.error("❌ Translation error:", err);
          removeLoadingOverlay();
        }
      }
    }
  });
}
