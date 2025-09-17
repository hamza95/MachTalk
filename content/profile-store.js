(() => {
  "use strict";

  if (window.WAT_PROFILE && window.WAT_CONTACT) return;

  try {
    const root = window.WAT || {};
    const service = root.resolve ? root.resolve("ProfileService") : null;
    if (!service) throw new Error("ProfileService no disponible");
  } catch (err) {
    console.error("[WAT/profile-shim] No se pudo inicializar perfil", err);
  }
})();
