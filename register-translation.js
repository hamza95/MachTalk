// src/bootstrap/register-translation.js
(() => {
    "use strict";
  
    try {
      const ns = window.WAT_INFRA_TRANSLATION;
      if (!ns?.createOpenAIAdapter) {
        console.error('[WAT/bootstrap] createOpenAIAdapter not found');
        return;
      }
  
      // Si tienes logger o authService reales, pásalos aquí:
      const translationAdapter = ns.createOpenAIAdapter({
        logger: console,
        // authService: window.WAT_AUTH?.service, // opcional
      });
  
      // Registra en tu contenedor si usas DI
      window.WAT = window.WAT || {};
      window.WAT.translation = translationAdapter;
  
      // Resolver por nombre para compatibilidad con commands
      const prevResolve = window.WAT.resolve?.bind(window.WAT);
      window.WAT.resolve = (name) => {
        if (name === 'TranslationService') return translationAdapter;
        if (prevResolve) return prevResolve(name);
        return null;
      };
  
      console.log('[WAT/bootstrap] TranslationService registered');
    } catch (err) {
      console.error('[WAT/bootstrap] register-translation error', err);
    }
  })();
  