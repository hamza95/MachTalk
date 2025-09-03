// content/safe-mode.js
(() => {
    "use strict";
    if (window.WAT_SAFE) return;
  
    let enabled = false;
    const once = (fn) => {
      let done = false;
      return (...a) => { if (done) return; done = true; try { fn(...a); } catch (e) { console.error("[WAT/safe] once err", e); } };
    };
  
    const listeners = new Set();
  
    function enable(reason = "manual") {
      if (enabled) return;
      enabled = true;
      console.log("[WAT/safe] ENABLED:", reason);
      for (const l of listeners) {
        try { l(); } catch (e) { console.error("[WAT/safe] listener error", e); }
      }
      listeners.clear();
      document.dispatchEvent(new CustomEvent("wat:enabled", { detail:{ reason } }));
    }
  
    function onEnable(cb) {
      if (enabled) { try { cb(); } catch (e) { console.error(e); } return; }
      listeners.add(cb);
    }
  
    window.WAT_SAFE = {
      isEnabled: () => enabled,
      enable: once(enable),
      onEnable
    };
  })();
  