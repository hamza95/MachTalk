(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  function resolve() {
    try {
      return root.resolve ? root.resolve("TranslationService") : null;
    } catch (err) {
      console.error("[WAT/popup-translation] No se pudo resolver TranslationService", err);
      return null;
    }
  }

  const service = resolve();
  if (!service) return;

  root.translation = root.translation || {};
  if (!root.translation.translate) root.translation.translate = service.translateStandard;
  if (!root.translation.translateExtended) root.translation.translateExtended = service.translateExtended;
  if (!root.translation.translateAuto) root.translation.translateAuto = service.translateAuto;
})();
