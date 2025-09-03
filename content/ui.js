// content/ui.js
// Overlay de sugerencias con parser robusto de alternativas.
// Quita por completo líneas como `--- ALT 1 ---` del contenido mostrado.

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

  // --- util: separa traducción y explicación (última línea entre paréntesis) ---
  function splitTranslationAndExplanation(raw) {
    const text = String(raw || "").replace(/\r\n/g, "\n").trim();

    // Limpieza defensiva: por si quedan separadores dentro del bloque
    const cleaned = text.replace(/^\s*---\s*ALT\s*\d+\s*---\s*$/gmi, "").trim();

    let lines = cleaned.split(/\n+/).map(s => s.trim()).filter(Boolean);
    let expl = "";
    if (lines.length >= 2 && /^\(.*\)$/.test(lines[lines.length - 1])) {
      expl = lines.pop().replace(/^\(|\)$/g, "").trim();
    }
    // Si hay alguna otra línea entre paréntesis, toma la primera como explicación y quítala.
    const kept = [];
    for (const l of lines) {
      if (/^\(.*\)$/.test(l) && !expl) {
        expl = l.replace(/^\(|\)$/g, "").trim();
      } else {
        kept.push(l);
      }
    }
    let main = kept.join("\n").trim();
    // Si la última línea trae paréntesis pegados, muévelos a expl.
    main = main.replace(/\s*\(([^\n()]{6,})\)\s*$/g, (_m, g1) => {
      if (!expl) expl = String(g1 || "").trim();
      return "";
    }).trim();

    return { trans: main, expl };
  }

  // --- PARSER PRINCIPAL ---
  // Si existen separadores, extrae cada bloque con una regex por-rango
  // y limpia cualquier línea `--- ALT n ---` del texto mostrado.
  function parseOptions(raw) {
    const src = String(raw || "").replace(/\r\n/g, "\n").trim();

    // ¿Hay separadores?
    const hasAlt = /(?:^|\n)\s*---\s*ALT\s*\d+\s*---\s*(?:\n|$)/i.test(src);
    if (hasAlt) {
      const blocks = [];
      const re = /(?:^|\n)\s*---\s*ALT\s*\d+\s*---\s*\n*([\s\S]*?)(?=\n\s*---\s*ALT\s*\d+\s*---|\s*$)/gi;
      let m;
      while ((m = re.exec(src))) {
        const body = (m[1] || "").trim();
        if (body) blocks.push(splitTranslationAndExplanation(body));
      }
      return blocks.slice(0, 3).filter(b => b.trans);
    }

    // Sin separadores → una sola opción
    const one = splitTranslationAndExplanation(src);
    return one.trans ? [one] : [];
  }

  function renderOption(container, item, onChoose) {
    const block = document.createElement("div");
    block.style = "margin-top:12px;padding:12px;border:1px solid #e0e0e0;border-radius:10px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.04);outline:none;";
    block.tabIndex = 0;

    const btn = document.createElement("button");
    btn.textContent = item.trans; // solo la traducción → NUNCA mostrará '--- ALT n ---'
    btn.style = [
      "all:unset;cursor:pointer;font-weight:700;font-size:18px;color:#1259d6;",
      "display:block;margin-bottom:8px;line-height:1.35;word-break:break-word;white-space:pre-wrap;"
    ].join("");
    btn.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); onChoose(item.trans); }, { once:true });
    block.appendChild(btn);

    if (item.expl) {
      const explEl = document.createElement("div");
      explEl.style = "font-size:13px;color:#666;line-height:1.4;white-space:pre-wrap;word-break:break-word;";
      explEl.textContent = `📝 ${item.expl}`;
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
      ? { title:"💡 Suggestions", more:"Show 2 more", loading:"Loading…", close:"Close" }
      : { title:"💡 Sugerencias", more:"Mostrar 2 más", loading:"Cargando…", close:"Cerrar" };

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
    moreBtn.style = "margin-top:10px;padding:8px 10px;border-radius:10px;border:1px solid #ddd;background:#f9f9f9;cursor:pointer;min-width:150px";
    let expanded = false;
    let busy = false;

    moreBtn.onclick = async () => {
      if (expanded || busy) return;
      busy = true;
      moreBtn.disabled = true;
      moreBtn.style.opacity = ".7";
      moreBtn.style.cursor = "default";
      moreBtn.textContent = STR.loading + " ⏳";

      try{
        const moreRaw = await window.fetchTranslationMore?.(original);
        const moreItems = parseOptions(moreRaw).slice(0,2);
        moreItems.forEach(it => renderOption(list, it, async (chosen) => {
          await replaceComposerText?.(chosen);
          wrap.remove(); focusComposer?.();
        }));
        expanded = true;
        moreBtn.remove();
      }catch(e){
        console.warn("[WAT/ui] more error:", e);
        moreBtn.disabled = false;
        moreBtn.style.opacity = "1";
        moreBtn.style.cursor = "pointer";
        moreBtn.textContent = STR.more + " ↻";
        busy = false;
      }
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
