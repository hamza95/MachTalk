(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  function resolveService() {
    try {
      return root.resolve ? root.resolve("TranslationService") : null;
    } catch (err) {
      console.error("[WAT/content-translation] No se pudo resolver TranslationService", err);
      return null;
    }
  }

  const service = resolveService();
  if (!service) return;

  root.translation = root.translation || {};
  root.translation.translate = service.translateStandard;
  root.translation.translateExtended = service.translateExtended;
  root.translation.translateAuto = service.translateAuto;
})();
