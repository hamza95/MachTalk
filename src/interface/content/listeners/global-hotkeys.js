(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  function isMac() {
    return /mac/i.test(navigator.platform) || (navigator.userAgentData && navigator.userAgentData.platform === "macOS");
  }

  function matchCombo(event, code, char) {
    const mac = isMac();
    const withMods = (event.ctrlKey && event.shiftKey) || (mac && event.metaKey && event.shiftKey);
    if (!withMods) return false;
    const key = (event.key || "").toLowerCase();
    return event.code === code || key === char;
  }

  function resolveHelpers() {
    try {
      return root.resolve ? root.resolve("ComposerHelpers") : null;
    } catch (err) {
      console.error("[WAT/hotkeys] ComposerHelpers no disponible", err);
      return null;
    }
  }

  function resolveHistoryFlow() {
    if (window.WATR_HIST?.startFlow) return window.WATR_HIST;
    try {
      if (root.resolve) {
        const flow = root.resolve("HistoryFlow");
        window.WATR_HIST = flow;
        return flow;
      }
    } catch (err) {
      console.error("[WAT/hotkeys] HistoryFlow no disponible", err);
    }
    return null;
  }

  function installCtrlK() {
    document.addEventListener("keydown", async (event) => {
      if (!matchCombo(event, "KeyK", "k")) return;
      event.preventDefault();
      event.stopPropagation();
      try {
        const history = resolveHistoryFlow();
        if (!history) return;
        if (history?.isRunning?.()) {
          history.stopAll("user-toggle");
          return;
        }
        await root.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });
        history?.startFlow?.();
      } catch (err) {
        console.error("[WAT/hotkeys] Error en Ctrl+Shift+K", err);
      }
    }, true);
  }

  let busyY = false;
  function installCtrlY() {
    document.addEventListener("keydown", async (event) => {
      if (!matchCombo(event, "KeyY", "y")) return;
      event.preventDefault();
      event.stopPropagation();
      if (busyY) return;
      busyY = true;
      const ui = root.ui || {};
      try {
        await root.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });
        const helpers = resolveHelpers() || {};
        const composer = helpers.findComposer?.();
        if (!composer) {
          alert("⚠️ No se encontró el input de WhatsApp.");
          return;
        }
        const text = helpers.getComposerText ? helpers.getComposerText(composer).trim() : (composer.innerText || "").trim();
        if (!text) {
          alert("⚠️ No hay texto para traducir.");
          return;
        }
        ui.showLoadingOverlay?.();
        const translationSvc = root.translation || {};
        let result = null;
        if (typeof translationSvc.translateAuto === "function") {
          result = await translationSvc.translateAuto({ text });
        } else if (typeof translationSvc.translate === "function") {
          result = await translationSvc.translate({ text });
        } else {
          throw new Error("TranslationService no disponible");
        }
        ui.removeLoadingOverlay?.();
        ui.showTranslationOverlay?.(text, result);
      } catch (err) {
        console.error("[WAT/hotkeys] Error en Ctrl+Shift+Y", err);
        root.ui?.removeLoadingOverlay?.();
        alert(err?.message || err);
      } finally {
        setTimeout(() => { busyY = false; }, 400);
      }
    }, true);
  }

  installCtrlK();
  installCtrlY();
})();
