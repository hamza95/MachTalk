// content/listeners-global.js
(function () {
  "use strict";

  // ===== util hotkeys =====
  function isMac() {
    return /mac/i.test(navigator.platform)
      || (navigator.userAgentData && navigator.userAgentData.platform === "macOS");
  }
  function matchCombo(e, key) {
    const mac = isMac();
    const withMods = (e.ctrlKey && e.shiftKey) || (mac && e.metaKey && e.shiftKey);
    return withMods && e.code === key;
  }

  // ===== Cmd/Ctrl+Shift+K → histórico =====
  function detectAndTranslateCtrlK() {
    document.addEventListener("keydown", async (e) => {
      if (!matchCombo(e, "KeyK")) return;
      e.preventDefault(); e.stopPropagation();
      try {
        await window.WAT_LAZY?.ensureHistoryModule?.();
        if (window.WATR_HIST?.isRunning?.()) {
          window.WATR_HIST.stopAll("user-toggle");
          return;
        }
        await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });
        window.WATR_HIST?.startFlow?.();
      } catch (err) { console.error("[WAT] K flow error:", err); }
    }, true);
  }

  // ===== Cmd/Ctrl+Shift+Y → traducir composer =====
  let Y_BUSY = false;
  function detectAndTranslateCtrlY() {
    document.addEventListener("keydown", async (e) => {
      if (!matchCombo(e, "KeyY")) return;
      e.preventDefault(); e.stopPropagation();
      if (Y_BUSY) return; Y_BUSY = true;
      try {
        await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });
        const { findComposer, getComposerText } = window.WAT_HELPERS || {};
        const ce = findComposer && findComposer();
        if (!ce) { alert("⚠️ No se encontró el input de WhatsApp."); return; }
        const text = getComposerText ? getComposerText(ce).trim() : (ce.innerText || "").trim();
        if (!text) { alert("⚠️ No hay texto para traducir."); return; }
        showLoadingOverlay?.();
        const tr = await fetchTranslation(text);
        removeLoadingOverlay?.();
        showTranslationOverlay?.(text, tr);
      } catch (err) {
        console.error("[WAT] Y flow error:", err);
        removeLoadingOverlay?.();
      } finally {
        setTimeout(()=>Y_BUSY=false, 400);
      }
    }, true);
  }

  // ===== ⚙️ Tuerca (visible solo con chat; no tapa botón nativo) =====
  const DEFAULT_RIGHT = 18;
  const DEFAULT_BOTTOM = 88;
  const GAP = 12;
  const MIN_BOTTOM = 64;
  const MAX_BOTTOM = 320;

  function chatIsOpen() {
    const composer =
      document.querySelector('[data-testid="conversation-compose-box-input"] div[contenteditable="true"]') ||
      document.querySelector('footer div[contenteditable="true"][data-tab]');
    return !!composer;
  }

  // usa los datos que me pasaste: aria-label y data-icon
  function findScrollBtn() {
    const sel = [
      '[aria-label="Desplazar hasta el final"]',
      '[data-testid="scroll-to-bottom-button"]',
      '[data-testid="scroll-down"]',
      '[data-icon="ic-chevron-down-wide"]',
      '[data-icon="chevron-down"]'
    ].join(",");
    const list = Array.from(document.querySelectorAll(sel))
      .map(n => n.closest("button") || n)
      .filter(el => el && el.offsetParent !== null);
    if (!list.length) return null;
    // preferimos el más abajo a la derecha
    list.sort((a,b)=>{
      const ra=a.getBoundingClientRect(), rb=b.getBoundingClientRect();
      const sa=(window.innerHeight-ra.bottom)+(window.innerWidth-ra.right);
      const sb=(window.innerHeight-rb.bottom)+(window.innerWidth-rb.right);
      return sa-sb;
    });
    return list[0];
  }

  function findReplyCloseBtn() {
    const xp = '//*[@id="main"]/footer/div[2]/div/div/span/div/div/div[2]/button';
    try {
      const res = document.evaluate(xp, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      const btn = res.singleNodeValue;
      if (btn && btn.offsetParent !== null) return btn;
    } catch (_) {}
    return null;
  }

  function calcBottom(el) {
    const r = el.getBoundingClientRect();
    return (window.innerHeight - r.top) + (r.height || 40) + GAP;
  }

  function ensureGear() {
    let g = document.getElementById("watc_gear_btn");
    if (!g) {
      g = document.createElement("button");
      g.id = "watc_gear_btn";
      g.title = "Configurar contacto";
      g.textContent = "⚙️";
      g.style = [
        "position:fixed",
        `right:${DEFAULT_RIGHT}px`,
        `bottom:${DEFAULT_BOTTOM}px`,
        "z-index:2147483647",
        "border:1px solid #ddd",
        "background:#fff",
        "border-radius:14px",
        "width:44px","height:44px",
        "display:flex","align-items:center","justify-content:center",
        "font-size:18px",
        "cursor:pointer",
        "box-shadow:0 3px 10px rgba(0,0,0,.16)"
      ].join(";");
      // click robusto
      g.addEventListener("click", (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        if (!window.WAT_CONTACT?.openEditorForActiveChat) {
          alert("⚠️ Falta cargar profile-store.js (WAT_CONTACT). Revisa el manifest.");
          return;
        }
        window.WAT_CONTACT.openEditorForActiveChat();
      }, true);
      document.body.appendChild(g);
    }
    return g;
  }

  function positionGear() {
    const gear = ensureGear();
    if (!chatIsOpen()) { gear.style.display = "none"; return; }
    gear.style.display = "flex";

    let bottom = DEFAULT_BOTTOM;
    const scrollBtn = findScrollBtn();
    if (scrollBtn) bottom = calcBottom(scrollBtn);
    const replyBtn = findReplyCloseBtn();
    if (replyBtn) bottom = Math.max(bottom, calcBottom(replyBtn));
    bottom = Math.max(MIN_BOTTOM, Math.min(MAX_BOTTOM, bottom));
    gear.style.right = DEFAULT_RIGHT + "px";
    gear.style.bottom = bottom + "px";
  }

  function installGear() {
    ensureGear();
    positionGear();

    const onMove = () => {
      if (installGear._raf) cancelAnimationFrame(installGear._raf);
      installGear._raf = requestAnimationFrame(positionGear);
    };
    window.addEventListener("scroll", onMove, { passive:true });
    window.addEventListener("resize", onMove, { passive:true });

    // WhatsApp mueve el DOM → observamos cambios
    const root = document.querySelector("#app") || document.body;
    const mo = new MutationObserver(onMove);
    mo.observe(root, {
      subtree:true, childList:true, attributes:true,
      attributeFilter:["class","style","data-testid","aria-label","data-icon"]
    });
  }

  // boot
  detectAndTranslateCtrlK();
  detectAndTranslateCtrlY();
  installGear();

  // export
  window.detectAndTranslateCtrlK = detectAndTranslateCtrlK;
})();
