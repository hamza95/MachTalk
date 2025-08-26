// =======================
// ui.js — Overlay con parser robusto
// - Enter: reemplaza en el composer y mantiene foco (2º Enter envía)
// - ↑/↓ para moverse entre opciones; clic también acepta
// - Título auto ES/EN según contenido
// - Sin barra de shortcuts
// =======================

(() => {
  "use strict";

  const ID_WRAP = "translator-overlay";
  const ID_LOADING = "loading-overlay";

  function showLoadingOverlay() {
    removeLoadingOverlay();
    const el = document.createElement("div");
    el.id = ID_LOADING;
    el.style = "position:fixed;bottom:120px;right:30px;padding:12px 20px;background:#f0f0f0;border-radius:8px;z-index:99999;font-size:14px;display:flex;align-items:center;gap:8px;color:#111;";
    el.innerHTML = `<span style='width:14px;height:14px;border:2px solid #ccc;border-top:2px solid #111;border-radius:50%;animation:spin 1s linear infinite;'></span><span>Translating...</span>`;
    if (!document.getElementById("wat-spin-style")) {
      const s = document.createElement("style");
      s.id = "wat-spin-style";
      s.textContent = `@keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }`;
      document.head.appendChild(s);
    }
    document.body.appendChild(el);
  }
  function removeLoadingOverlay() {
    const el = document.getElementById(ID_LOADING);
    if (el) el.remove();
  }

  // ---------- Parser robusto ----------
  function parseOptions(raw) {
    const blocks = String(raw || "")
      .trim()
      .split(/\n(?=\d+\.\s)/); // separa por opciones numeradas

    const out = [];
    for (const blk of blocks) {
      let s = blk.trim();

      // Elimina numeración "1. "
      s = s.replace(/^\s*\d+\.\s*/, "");

      // Divide en líneas (por si la explicación viene en la siguiente línea)
      const lines = s.split(/\n+/).map(x => x.trim()).filter(Boolean);

      // 1) Candidato de traducción = primera línea
      let trans = lines.shift() || "";
      let expl = "";

      // 2) Si la siguiente línea es "(...)" → explicación
      if (lines.length && /^\(.*\)$/.test(lines[0])) {
        expl = lines.shift();
      } else {
        // 3) Explicación al final de la misma línea
        const m = trans.match(/^(.*?)(?:\s*\(([^()]{6,})\))\s*$/);
        if (m) {
          trans = m[1].trim();
          expl = `(${m[2].trim()})`;
        }
      }
      expl = expl.replace(/^\(|\)$/g, "").trim();
      if (trans) out.push({ trans, expl });
    }
    return out;
  }

  // Detección simple para el título del overlay
  const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;
  const ES_STOP = /\b(que|de|la|el|y|a|en|no|es|si|lo|me|te|se|mi|tu|ya|pero|porque|para|con|por|esto|eso|esta|hola|gracias)\b/i;
  function guessUiLang(options) {
    const text = options.map(o => o.trans).join(" ");
    return (ES_CHARS.test(text) || ES_STOP.test(text)) ? "es" : "en";
  }

  // ---------- Overlay ----------
  function showTranslationOverlay(original, translation) {
    const { replaceComposerText, focusComposer } = window.WAT_HELPERS || {};
    const prev = document.getElementById(ID_WRAP); if (prev) prev.remove();
    removeLoadingOverlay();

    const items = parseOptions(translation);
    if (!items.length) return;

    // Título según idioma de opciones
    const uiLang = guessUiLang(items);
    const TITLE = uiLang === "es" ? "💡 Sugerencias" : "💡 Suggestions";

    const wrap = document.createElement("div");
    wrap.id = ID_WRAP;
    wrap.style = [
      "position:fixed;bottom:100px;right:20px;width:420px;max-height:60vh;overflow:auto;",
      "background:#fff;color:#111;padding:18px;border-radius:12px;",
      "box-shadow:0 6px 16px rgba(0,0,0,0.25);z-index:99999;",
      "font-family:sans-serif;font-size:14px;"
    ].join("");

    // Header
    const header = document.createElement("div");
    header.style = "display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;";
    header.innerHTML = `<strong style="font-size:15px">${TITLE}</strong>`;
    const close = document.createElement("button");
    close.textContent = "✕";
    close.style = "all:unset;cursor:pointer;font-size:16px;color:#555;padding:4px 6px;border-radius:6px;";
    close.addEventListener("click", () => { wrap.remove(); focusComposer?.(); }, { once:true });
    header.appendChild(close);
    wrap.appendChild(header);

    const list = document.createElement("div");
    wrap.appendChild(list);

    // Para navegación con teclas
    const blocksEls = [];

    items.forEach(({ trans, expl }, i) => {
      const block = document.createElement("div");
      block.style = "margin-top:12px;padding:12px;border:1px solid #e0e0e0;border-radius:10px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.04);outline:none;";
      block.tabIndex = 0;

      const btn = document.createElement("button");
      btn.textContent = trans;                   // sólo la traducción
      btn.style = [
        "all:unset;cursor:pointer;font-weight:600;font-size:15px;color:#0056b3;",
        "display:block;margin-bottom:8px;line-height:1.3;word-break:break-word;"
      ].join("");
      // Aceptar por clic
      btn.addEventListener("click", async (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        btn.disabled = true;
        await replaceComposerText?.(trans);
        wrap.remove();
        focusComposer?.();
      }, { once:true });
      block.appendChild(btn);

      if (expl) {
        const explEl = document.createElement("div");
        explEl.style = "font-size:13px;color:#555;line-height:1.4;white-space:pre-wrap;word-break:break-word;";
        explEl.textContent = `📝 ${expl}`;
        block.appendChild(explEl);
      }

      // efecto de "seleccionado"
      block.addEventListener("focus", () => block.style.borderColor = "#6ea8fe");
      block.addEventListener("blur",  () => block.style.borderColor = "#e0e0e0");

      list.appendChild(block);
      blocksEls.push({ block, btn, trans });
    });

    document.body.appendChild(wrap);

    // ---- Navegación con teclado ----
    let idx = 0;
    const setActive = (i) => {
      idx = Math.max(0, Math.min(blocksEls.length - 1, i));
      blocksEls[idx]?.block.focus();
    };
    setActive(0);

    const onKey = (e) => {
      if (!wrap.isConnected) { document.removeEventListener("keydown", onKey, { capture:true }); return; }

      if (e.key === "Escape") {
        e.preventDefault(); e.stopPropagation();
        wrap.remove(); focusComposer?.(); return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault(); e.stopPropagation();
        setActive(idx + 1); return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault(); e.stopPropagation();
        setActive(idx - 1); return;
      }
      if (e.key === "Enter") {
        e.preventDefault(); e.stopPropagation();
        const t = blocksEls[idx]?.trans || "";
        if (t) {
          replaceComposerText?.(t).then(()=>{ wrap.remove(); focusComposer?.(); });
        } else {
          wrap.remove(); focusComposer?.();
        }
        return;
      }
      // numérico rápido 1/2/3
      if (/^[1-9]$/.test(e.key)) {
        const n = Number(e.key) - 1;
        if (n < blocksEls.length) {
          e.preventDefault(); e.stopPropagation();
          const t = blocksEls[n]?.trans || "";
          if (t) {
            replaceComposerText?.(t).then(()=>{ wrap.remove(); focusComposer?.(); });
          } else {
            wrap.remove(); focusComposer?.();
          }
        }
      }
    };
    document.addEventListener("keydown", onKey, { capture:true });

    // Limpia el handler cuando se quite el overlay
    const obs = new MutationObserver(() => {
      if (!wrap.isConnected) document.removeEventListener("keydown", onKey, { capture:true });
    });
    obs.observe(document.body, { childList: true });
  }

  // Exponer API que usa el resto del código
  window.showLoadingOverlay = showLoadingOverlay;
  window.removeLoadingOverlay = removeLoadingOverlay;
  window.showTranslationOverlay = showTranslationOverlay;
  window.removeOverlay = function(){ const w = document.getElementById(ID_WRAP); if (w) w.remove(); };
})();
