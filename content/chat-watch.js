// content/chat-watch.js
(() => {
    "use strict";
    const TAG = "[WAT/chat-watch]";
    if (window.__WAT_CHATWATCH_LOADED) return; window.__WAT_CHATWATCH_LOADED = true;
  
    let lastK = "";
    const getK = () => (window.WAT_PROFILE?.getActiveChatKey?.() || "current");
  
    function cleanup(reason){
      try{ window.removeOverlay?.(); }catch{}
      try{ window.removeLoadingOverlay?.(); }catch{}
      try{ window.WATR_HIST?.stopAll?.(reason||"chat-change"); }catch{}
    }
  
    const mo = new MutationObserver(() => {
      const k = getK();
      if (k && k !== lastK) {
        lastK = k;
        console.log(TAG, "chat changed:", k);
        cleanup("chat-change");
      }
    });
    mo.observe(document.documentElement, { childList:true, attributes:true, subtree:true });
  
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        try{ window.removeLoadingOverlay?.(); }catch{}
        try{ window.WATR_HIST?.stopAll?.("tab-hidden"); }catch{}
      }
    });
  
    lastK = getK();
    console.log(TAG, "ready key:", lastK);
  })();
  