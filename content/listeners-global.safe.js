// content/listeners-global.js
(function () {
    "use strict";
  
    // =========================
    // Hotkeys
    // =========================
    function isMac() {
      return /mac/i.test(navigator.platform)
        || (navigator.userAgentData && navigator.userAgentData.platform === "macOS");
    }
    function matchCombo(e, key) {
      const mac = isMac();
      const withMods = (e.ctrlKey && e.shiftKey) || (mac && e.metaKey && e.shiftKey);
      return withMods && e.code === key;
    }
  
    // ---- Cmd/Ctrl+Shift+K → histórico
    function detectAndTranslateCtrlK() {
      document.addEventListener(
        "keydown",
        async (e) => {
          if (!matchCombo(e, "KeyK")) return;
          e.preventDefault();
          e.stopPropagation();
          try {
            // Carga módulo histórico on-demand
            await window.WAT_LAZY?.ensureHistoryModule?.();
            // Onboarding si falta
            await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });
            // Empieza flujo
            window.WATR_HIST?.startFlow?.();
          } catch (err) {
            console.error("[WAT] K flow error:", err);
          }
        },
        true
      );
    }
  
    // ---- Cmd/Ctrl+Shift+Y → traducir input actual
    let Y_BUSY = false;
    function detectAndTranslateCtrlY() {
      document.addEventListener(
        "keydown",
        async (e) => {
          if (!matchCombo(e, "KeyY")) return;
          e.preventDefault();
          e.stopPropagation();
          if (Y_BUSY) return;
          Y_BUSY = true;
          try {
            await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });
  
            const { findComposer, getComposerText } = window.WAT_HELPERS || {};
            const ce = findComposer && findComposer();
            if (!ce) {
              alert("⚠️ No se encontró el input de WhatsApp.");
              return;
            }
            const text = getComposerText ? getComposerText(ce).trim() : (ce.innerText || "").trim();
            if (!text) {
              alert("⚠️ No hay texto para traducir.");
              return;
            }
  
            showLoadingOverlay?.();
            const tr = await fetchTranslation(text);
            removeLoadingOverlay?.();
            showTranslationOverlay?.(text, tr);
          } catch (err) {
            console.error("[WAT] Y flow error:", err);
            removeLoadingOverlay?.();
          } finally {
            setTimeout(() => (Y_BUSY = false), 500);
          }
        },
        true
      );
    }
  
    // =========================
    // ⚙️ Tuerca SIEMPRE visible en chat y SIN TAPAR el botón nativo “bajar al final”
    // =========================
    const DEFAULT_RIGHT = 18;
    const DEFAULT_BOTTOM = 88;
    const GAP = 14;        // Separación respecto al botón nativo
    const MIN_BOTTOM = 64; // Nunca menos de esto
    const MAX_BOTTOM = 320;
  
    function isVisible(el) {
      if (!el || el.offsetParent === null) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }
  
    // Detecta si hay chat abierto: busca el composer real
    function chatIsOpen() {
      const composer =
        document.querySelector('[data-testid="conversation-compose-box-input"] div[contenteditable="true"]') ||
        document.querySelector('footer div[contenteditable="true"][data-tab]');
      return !!composer;
    }
  
    // Busca el botón nativo de WA para bajar al final (varía por versión/idioma)
    function findScrollDownButton() {
      const candidates = Array.from(
        document.querySelectorAll(
          [
            '[data-testid="scroll-to-bottom-button"]',
            '[data-testid="scroll-down"]',
            '[data-testid*="scroll"]',
            '[aria-label*="bajar"]',
            '[aria-label*="final"]',
            '[aria-label*="Scroll"]',
            '[data-icon="chevron-down"]',
          ].join(",")
        )
      ).filter(isVisible);
  
      if (!candidates.length) return null;
  
      // Escoge el que esté abajo a la derecha
      candidates.sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const sa = (window.innerHeight - ra.bottom) + (window.innerWidth - ra.right);
        const sb = (window.innerHeight - rb.bottom) + (window.innerWidth - rb.right);
        return sa - sb; // menor score = más abajo/derecha
      });
      return candidates[0] || null;
    }
  
    function ensureGearElement() {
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
          "border-radius:10px",
          "padding:8px 10px",
          "cursor:pointer",
          "box-shadow:0 2px 8px rgba(0,0,0,.12)",
          "pointer-events:auto",
          "contain:layout style paint",
        ].join(";");
        g.addEventListener(
          "click",
          (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            window.WAT_CONTACT?.openEditorForActiveChat?.();
          },
          true
        );
        document.body.appendChild(g);
      }
      return g;
    }
  
    function rectsOverlap(a, b) {
      if (!a || !b) return false;
      return !(
        a.right <= b.left ||
        a.left >= b.right ||
        a.bottom <= b.top ||
        a.top >= b.bottom
      );
    }
  
    function positionGear() {
      const gear = ensureGearElement();
  
      // Mostrar solo si hay chat abierto
      if (!chatIsOpen()) {
        gear.style.display = "none";
        return;
      }
      gear.style.display = "block";
  
      const btn = findScrollDownButton();
  
      // Caso base: no hay botón visible → posición por defecto
      if (!btn) {
        gear.style.right = DEFAULT_RIGHT + "px";
        gear.style.bottom = DEFAULT_BOTTOM + "px";
        return;
      }
  
      const r = btn.getBoundingClientRect();
      const gearH = gear.offsetHeight || 36;
  
      // Colocar justo por encima del botón (top del gear = top del botón - GAP - alto gear)
      let bottom = Math.max(
        MIN_BOTTOM,
        Math.min(MAX_BOTTOM, window.innerHeight - r.top + GAP)
      );
  
      gear.style.right = DEFAULT_RIGHT + "px";
      gear.style.bottom = bottom + "px";
  
      // Verificación de solape: si aún se pisan, sube un poco más
      const gRect = gear.getBoundingClientRect();
      if (rectsOverlap(gRect, r)) {
        bottom = Math.max(
          MIN_BOTTOM,
          Math.min(
            MAX_BOTTOM,
            window.innerHeight - r.top + GAP + (r.height || 40) // empujón extra
          )
        );
        gear.style.bottom = bottom + "px";
      }
    }
  
    // Observadores para recolocar en tiempo real
    function installGear() {
      ensureGearElement();
      positionGear();
  
      const onMove = () => {
        // throttling con rAF
        if (installGear._raf) cancelAnimationFrame(installGear._raf);
        installGear._raf = requestAnimationFrame(positionGear);
      };
      window.addEventListener("scroll", onMove, { passive: true });
      window.addEventListener("resize", onMove, { passive: true });
  
      const root = document.querySelector("#app") || document.body;
      const mo = new MutationObserver(() => onMove());
      mo.observe(root, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["class", "style", "data-testid", "aria-label"],
      });
    }
  
    // =========================
    // Boot
    // =========================
    detectAndTranslateCtrlK();
    detectAndTranslateCtrlY();
    installGear();
  
    // Export por compatibilidad
    window.detectAndTranslateCtrlK = detectAndTranslateCtrlK;
  })();
  