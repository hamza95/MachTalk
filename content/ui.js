// content/ui.js
// Overlay de sugerencias: mejor opción + “Mostrar 2 más”.
// Garantiza que la explicación NUNCA quede dentro del texto clickeable (azul).

(() => {
  "use strict";

  const ID_WRAP = "translator-overlay";
  const ID_LOADING = "loading-overlay";

  async function getUiLang() {
    try {
      const u = await window.WAT_PROFILE?.getUserProfile?.();
      const lang = (u?.lang || u?.native_lang || "es").toLowerCase();
      return lang.startsWith("en") ? "en" : "es";
    } catch { return "es"; }
  }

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

  // --- Util: separar explicación de cualquier forma “pegada” ---
  function splitTranslationAndExplanation(raw) {
    // Normaliza saltos
    const text = String(raw || "").replace(/\r\n/g, "\n").trim();

    // 1) Si la última línea es exactamente "(...)" → explicación
    let lines = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
    let expl = "";
    if (lines.length >= 2 && /^\(.*\)$/.test(lines[lines.length - 1])) {
      expl = lines.pop().replace(/^\(|\)$/g, "").trim();
    }

    // 2) Aún así, si quedaron líneas de solo paréntesis en medio, extráelas
    const kept = [];
    for (const l of lines) {
      if (/^\(.*\)$/.test(l) && !expl) {
        expl = l.replace(/^\(|\)$/g, "").trim();
      } else {
        kept.push(l);
      }
    }
    let main = kept.join("\n").trim();

    // 3) Si el modelo metió “( … )” al FINAL de la misma línea → córtalo
    //    Evita cortar paréntesis cortos tipo "(?)" en URLs etc.: exigimos 6+ chars dentro.
    main = main.replace(/\s*\(([^\n()]{6,})\)\s*$/g, (_m, g1) => {
      if (!expl) expl = String(g1 || "").trim();
      return ""; // quita del botón
    }).trim();

    return { trans: main, expl };
  }

  // --- Detección de opciones verdaderas (1.)/(1)) con explicación debajo ---
  function looksLikeOptions(text) {
    const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
    const idxs = [];
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*\d+[.)]\s+/.test(lines[i])) idxs.push(i);
    }
    if (idxs.length < 2) return false;

    let explPairs = 0;
    for (const i of idxs) {
      const next = (lines[i + 1] || "").trim();
      const next2 = (lines[i + 2] || "").trim();
      if (/^\(.*\)$/.test(next) || (/^\(.*\)$/.test(next2) && !/^\s*\d+[.)]\s+/.test(next))) {
        explPairs++;
      }
    }
    return explPairs >= 2;
  }

  function parseOptions(raw) {
    const src = String(raw || "").trim().replace(/\r\n/g, "\n");

    if (looksLikeOptions(src)) {
      const parts = src.split(/\n(?=\d+[.)]\s+)/);
      const items = [];
      for (let p of parts) {
        p = p.trim().replace(/^\d+[.)]\s+/, "");
        const { trans, expl } = splitTranslationAndExplanation(p);
        if (trans) items.push({ trans, expl });
      }
      return items.length ? items : [{ trans: src, expl: "" }];
    }

    // Caso normal: 1 bloque (mejor opción)
    const { trans, expl } = splitTranslationAndExplanation(src);
    return trans ? [{ trans, expl }] : [];
  }

  function renderOption(container, item, onChoose) {
    const block = document.createElement("div");
    block.style = "margin-top:12px;padding:12px;border:1px solid #e0e0e0;border-radius:10px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.04);outline:none;";
    block.tabIndex = 0;

    const btn = document.createElement("button");
    btn.textContent = item.trans; // ← SOLO traducción, sin explicación
    btn.style = [
      "all:unset;cursor:pointer;font-weight:700;font-size:18px;color:#1259d6;",
      "display:block;margin-bottom:8px;line-height:1.35;word-break:break-word;white-space:pre-wrap;"
    ].join("");
    btn.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); onChoose(item.trans); }, { once:true });
    block.appendChild(btn);

    if (item.expl) {
      const explEl = document.createElement("div");
      explEl.style = "font-size:13px;color:#666;line-height:1.4;white-space:pre-wrap;word-break:break-word;";
      explEl.textContent = `📝 ${item.expl}`; // ← siempre en gris
      block.appendChild(explEl);
    }

    container.appendChild(block);
    return block;
  }

  async function showTranslationOverlay(original, bestOrList) {
    const { replaceComposerText, focusComposer } = window.WAT_HELPERS || {};
    const prev = document.getElementById(ID_WRAP); if (prev) prev.remove();
    removeLoadingOverlay();

    const items = parseOptions(bestOrList);
    if (!items.length) return;

    const uiLang = await getUiLang();
    const STR = uiLang === "en"
      ? { title:"💡 Suggestions", more:"Show 2 more", close:"Close" }
      : { title:"💡 Sugerencias", more:"Mostrar 2 más", close:"Cerrar" };

    const wrap = document.createElement("div");
    wrap.id = ID_WRAP;
    wrap.style = [
      "position:fixed;bottom:100px;right:20px;width:min(560px,92vw);max-height:70vh;overflow:auto;",
      "background:#fff;color:#111;padding:18px;border-radius:12px;",
      "box-shadow:0 6px 16px rgba(0,0,0,0.25);z-index:99999;",
      "font-family:system-ui,-apple-system,Segoe UI,Roboto,Inter,Inter,sans-serif;font-size:14px;"
    ].join("");
    wrap.style.visibility = "hidden";

    const header = document.createElement("div");
    header.style = "display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;";
    header.innerHTML = `<strong style="font-size:16px">${STR.title}</strong>`;
    const close = document.createElement("button");
    close.textContent = "✕";
    close.title = STR.close;
    close.style = "all:unset;cursor:pointer;font-size:16px;color:#555;padding:4px 6px;border-radius:6px;";
    close.addEventListener("click", () => { wrap.remove(); focusComposer?.(); }, { once:true });
    header.appendChild(close);
    wrap.appendChild(header);

    const list = document.createElement("div");
    wrap.appendChild(list);

    renderOption(list, items[0], async (chosen) => {
      await replaceComposerText?.(chosen);
      wrap.remove(); focusComposer?.();
    });

    const moreBtn = document.createElement("button");
    moreBtn.textContent = STR.more;
    moreBtn.style = "margin-top:10px;padding:8px 10px;border-radius:10px;border:1px solid #ddd;background:#f9f9f9;cursor:pointer";
    let expanded = false;
    moreBtn.onclick = async () => {
      if (expanded) return;
      expanded = true;
      try{
        const moreRaw = await window.fetchTranslationMore?.(original);
        const moreItems = parseOptions(moreRaw).slice(0,2);
        moreItems.forEach(it => renderOption(list, it, async (chosen) => {
          await replaceComposerText?.(chosen);
          wrap.remove(); focusComposer?.();
        }));
      }catch(e){ console.warn("[WAT/ui] more error:", e); }
      moreBtn.remove();
    };
    wrap.appendChild(moreBtn);

    document.body.appendChild(wrap);
    requestAnimationFrame(() => { wrap.style.visibility = "visible"; });

    const onKey = (e) => {
      if (!wrap.isConnected) { document.removeEventListener("keydown", onKey, { capture:true }); return; }
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); wrap.remove(); focusComposer?.(); return; }
      if (e.key === "Enter") {
        e.preventDefault(); e.stopPropagation();
        const firstBtn = list.querySelector("button");
        if (firstBtn) firstBtn.click(); else { wrap.remove(); focusComposer?.(); }
      }
    };
    document.addEventListener("keydown", onKey, { capture:true });

    const obs = new MutationObserver(() => {
      if (!wrap.isConnected) document.removeEventListener("keydown", onKey, { capture:true });
    });
    obs.observe(document.body, { childList: true });
  }

  window.showLoadingOverlay = showLoadingOverlay;
  window.removeLoadingOverlay = removeLoadingOverlay;
  window.showTranslationOverlay = showTranslationOverlay;
  window.removeOverlay = function(){ const w = document.getElementById(ID_WRAP); if (w) w.remove(); };
})();
