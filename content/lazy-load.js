// content/lazy-load.js
(() => {
    "use strict";
    if (window.WAT_LAZY) return;
  
    function loadScriptOnce(path) {
      const key = "__wat_lazy_loaded__" + path;
      if (window[key]) return window[key];
  
      window[key] = new Promise((resolve, reject) => {
        const url = chrome.runtime.getURL(path);
        const s = document.createElement("script");
        s.src = url;
        s.async = true;
        s.onload = () => resolve(true);
        s.onerror = (e) => reject(new Error("Failed to load " + path));
        (document.head || document.documentElement).appendChild(s);
      });
      return window[key];
    }
  
    async function ensureHistoryModule() {
      // Carga sólo si no existe API
      if (window.WATR_HIST?.startFlow) return;
      // Asegúrate de tener el archivo correcto (tu translate-history.js real)
      await loadScriptOnce("content/translate-history.js");
    }
  
    window.WAT_LAZY = { loadScriptOnce, ensureHistoryModule };
  })();
  