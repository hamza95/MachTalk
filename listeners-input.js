function detectAndInterceptEnterKey() {
  const observer = new MutationObserver(() => {
    const textarea = Array.from(document.querySelectorAll('div[contenteditable="true"][role="textbox"]'))
      .find(el => el.getAttribute('aria-label')?.toLowerCase().includes('type a message'));

    if (textarea && !textarea.dataset.interceptorAttached) {
      textarea.dataset.interceptorAttached = "true";

      textarea.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "a" && e.ctrlKey) {
          e.preventDefault();

          setTimeout(async () => {
            const message = window.getSelection().toString().trim();
            if (message && isEnglish(message)) {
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
          }, 0);
        }
      }, true);
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
}
