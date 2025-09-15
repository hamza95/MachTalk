(function () {
  "use strict";

  function initSelectionTranslateListener() {
    const observer = new MutationObserver(() => {
      const composer = Array.from(
        document.querySelectorAll('div[contenteditable="true"][role="textbox"]')
      ).find((el) => el.getAttribute("aria-label")?.toLowerCase().includes("type a message"));

      if (composer && !composer.dataset.interceptorAttached) {
        composer.dataset.interceptorAttached = "true";

        composer.addEventListener("keydown", (e) => {
          if (e.key.toLowerCase() === "a" && e.ctrlKey) {
            e.preventDefault();

            setTimeout(async () => {
              const message = window.getSelection().toString().trim();
              const isEnglish = window.WAT_HELPERS?.isProbablyEnglish;
              if (message && (!isEnglish || isEnglish(message))) {
                showLoadingOverlay();

                try {
                  const translation = await fetchTranslation(message);
                  removeLoadingOverlay();
                  showTranslationOverlay(message, translation, composer);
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

  initSelectionTranslateListener();
})();

