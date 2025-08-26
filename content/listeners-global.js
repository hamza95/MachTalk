function detectAndTranslateCtrlK() {
  document.addEventListener("keydown", async (e) => {
    const isMac = /mac/i.test(navigator.platform)
      || (navigator.userAgentData && navigator.userAgentData.platform === "macOS");
    const isK = e.code === "KeyK";
    const ok = (e.ctrlKey && isK) || (isMac && e.metaKey && isK);
    if (!ok) return;

    e.preventDefault(); e.stopPropagation();

    const sel = window.getSelection();
    let message = sel ? (sel.toString().trim()) : "";
    if (!message && sel && sel.anchorNode) {
      const anchorEl = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      const bubble = anchorEl && (anchorEl.closest('[data-testid="msg-container"]') || anchorEl.closest('div.copyable-text'));
      if (bubble) message = bubble.innerText.trim();
    }
    if (!message) {
      const h = window.WAT_HELPERS || {};
      const ce = h.findComposer && h.findComposer();
      if (ce) message = h.getComposerText ? h.getComposerText(ce) : ce.innerText.trim();
    }
    if (!message) { alert("⚠️ No message selected or found."); return; }

    // ✅ Ya NO bloqueamos por idioma. translator.js autodirige EN↔ES.
    showLoadingOverlay();
    try {
      const tr = await fetchTranslation(message);
      removeLoadingOverlay();
      showTranslationOverlay(message, tr);
    } catch (err) {
      console.error("❌ Translation error:", err);
      removeLoadingOverlay();
    }
  }, true);
}
