(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  const ID_WRAP = "translator-overlay";
  const ID_LOADING = "loading-overlay";

  function resolveHelpers() {
    try {
      return root.resolve ? root.resolve("ComposerHelpers") : null;
    } catch (err) {
      console.error("[WAT/overlay] ComposerHelpers no disponible", err);
      return null;
    }
  }

  async function getUiLang() {
    try {
      const profile = await root.WAT_PROFILE?.getUserProfile?.();
      const lang = (profile?.lang || profile?.native_lang || "en").toLowerCase();
      return lang.startsWith("en") ? "en" : "es";
    } catch {
      return "en";
    }
  }

  function ensureSpinCss() {
    if (document.getElementById("wat-spin-style")) return;
    const style = document.createElement("style");
    style.id = "wat-spin-style";
    style.textContent = `@keyframes spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }`;
    document.head.appendChild(style);
  }

  function showLoadingOverlay() {
    removeLoadingOverlay();
    const el = document.createElement("div");
    el.id = ID_LOADING;
    el.style = "position:fixed;bottom:120px;right:30px;padding:12px 20px;background:#f0f0f0;border-radius:8px;z-index:99999;font-size:14px;display:flex;align-items:center;gap:8px;color:#111;";
    el.innerHTML = `<span style='width:14px;height:14px;border:2px solid #ccc;border-top:2px solid #111;border-radius:50%;animation:spin 1s linear infinite;'></span><span>Translating...</span>`;
    ensureSpinCss();
    document.body.appendChild(el);
  }

  function removeLoadingOverlay() {
    document.getElementById(ID_LOADING)?.remove();
  }

  function splitTranslationAndExplanation(raw) {
    const text = String(raw || "").replace(/\r\n/g, "\n").trim();
    const cleaned = text.replace(/^\s*---\s*ALT\s*\d+\s*---\s*$/gmi, "").trim();

    const lines = cleaned.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    let explanation = "";
    const kept = [];
    lines.forEach((line) => {
      if (/^\(.*\)$/.test(line)) {
        if (!explanation) {
          explanation = line.replace(/^\(|\)$/g, "").trim();
        }
      } else {
        kept.push(line);
      }
    });

    let translation = kept.join("\n").trim();
    translation = translation.replace(/\s*\(([^\n()]{6,})\)\s*$/g, (_match, group) => {
      if (!explanation) explanation = String(group || "").trim();
      return "";
    }).trim();

    return { trans: translation, expl: explanation };
  }

  function parseOptions(raw) {
    const source = String(raw || "").replace(/\r\n/g, "\n").trim();
    const hasAlt = /(?:^|\n)\s*---\s*ALT\s*\d+\s*---\s*(?:\n|$)/i.test(source);
    if (hasAlt) {
      const blocks = [];
      const regex = /(?:^|\n)\s*---\s*ALT\s*\d+\s*---\s*\n*([\s\S]*?)(?=\n\s*---\s*ALT\s*\d+\s*---|\s*$)/gi;
      let match;
      while ((match = regex.exec(source))) {
        const body = (match[1] || "").trim();
        if (body) blocks.push(splitTranslationAndExplanation(body));
      }
      return blocks.slice(0, 3).filter((b) => b.trans);
    }
    const single = splitTranslationAndExplanation(source);
    return single.trans ? [single] : [];
  }

  function renderOption(container, item, onChoose) {
    const block = document.createElement("div");
    block.style = "margin-top:12px;padding:12px;border:1px solid #e0e0e0;border-radius:10px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.04);outline:none;";
    block.tabIndex = 0;

    const button = document.createElement("button");
    button.textContent = item.trans;
    button.style = [
      "all:unset",
      "cursor:pointer",
      "font-weight:700",
      "font-size:18px",
      "color:#1259d6",
      "display:block",
      "margin-bottom:8px",
      "line-height:1.35",
      "word-break:break-word",
      "white-space:pre-wrap"
    ].join(";");
    button.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onChoose(item.trans);
    }, { once: true });
    block.appendChild(button);

    if (item.expl) {
      const expl = document.createElement("div");
      expl.style = "font-size:13px;color:#666;line-height:1.4;white-space:pre-wrap;word-break:break-word;";
      expl.textContent = `📝 ${item.expl}`;
      block.appendChild(expl);
    }

    container.appendChild(block);
    return block;
  }

  async function showTranslationOverlay(original, rawOutput) {
    const helpers = resolveHelpers() || {};
    const { replaceComposerText, focusComposer } = helpers;
    document.getElementById(ID_WRAP)?.remove();
    removeLoadingOverlay();

    const items = parseOptions(rawOutput);
    if (!items.length) return;

    const uiLang = await getUiLang();
    const STR = uiLang === "en"
      ? { title: "💡 Suggestions", more: "Show 2 more", loading: "Loading…", close: "Close" }
      : { title: "💡 Sugerencias", more: "Mostrar 2 más", loading: "Cargando…", close: "Cerrar" };

    const wrap = document.createElement("div");
    wrap.id = ID_WRAP;
    wrap.style = [
      "position:fixed",
      "bottom:100px",
      "right:20px",
      "width:min(560px,92vw)",
      "max-height:70vh",
      "overflow:auto",
      "background:#fff",
      "color:#111",
      "padding:18px",
      "border-radius:12px",
      "box-shadow:0 6px 16px rgba(0,0,0,0.25)",
      "z-index:99999",
      "font-family:system-ui,-apple-system,Segoe UI,Roboto,Inter,sans-serif",
      "font-size:14px"
    ].join(";");
    wrap.style.visibility = "hidden";

    const header = document.createElement("div");
    header.style = "display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;";
    header.innerHTML = `<strong style="font-size:16px">${STR.title}</strong>`;
    const close = document.createElement("button");
    close.textContent = "✕";
    close.title = STR.close;
    close.style = "all:unset;cursor:pointer;font-size:16px;color:#555;padding:4px 6px;border-radius:6px;";
    close.addEventListener("click", () => {
      wrap.remove();
      focusComposer?.();
    }, { once: true });
    header.appendChild(close);
    wrap.appendChild(header);

    const list = document.createElement("div");
    wrap.appendChild(list);

    renderOption(list, items[0], async (chosen) => {
      await replaceComposerText?.(chosen);
      wrap.remove();
      focusComposer?.();
    });

    const moreBtn = document.createElement("button");
    moreBtn.textContent = STR.more;
    moreBtn.style = "margin-top:10px;padding:8px 10px;border-radius:10px;border:1px solid #ddd;background:#f9f9f9;cursor:pointer;min-width:150px";
    wrap.appendChild(moreBtn);

    let expanded = false;
    let busy = false;

    moreBtn.addEventListener("click", async () => {
      if (expanded || busy) return;
      busy = true;
      moreBtn.disabled = true;
      moreBtn.style.opacity = ".7";
      moreBtn.style.cursor = "default";
      moreBtn.textContent = `${STR.loading} ⏳`;
      try {
        let translationSvc = root.translation;
        if ((!translationSvc || !translationSvc.translateExtended) && root.resolve) {
          try { translationSvc = root.resolve("TranslationService"); }
          catch (err) { console.error("[WAT/overlay] TranslationService no disponible", err); }
        }
        if (!translationSvc?.translateExtended) throw new Error("TranslationService no disponible");
        const moreRaw = await translationSvc.translateExtended({ text: original });
        const moreItems = parseOptions(moreRaw).slice(0, 2);
        moreItems.forEach((item) => renderOption(list, item, async (chosen) => {
          await replaceComposerText?.(chosen);
          wrap.remove();
          focusComposer?.();
        }));
        expanded = true;
        moreBtn.remove();
      } catch (err) {
        console.warn("[WAT/ui] more error:", err);
        moreBtn.disabled = false;
        moreBtn.style.opacity = "1";
        moreBtn.style.cursor = "pointer";
        moreBtn.textContent = `${STR.more} ↻`;
        busy = false;
      }
    });

    document.body.appendChild(wrap);
    requestAnimationFrame(() => {
      wrap.style.visibility = "visible";
    });

    const onKey = (e) => {
      if (!wrap.isConnected) {
        document.removeEventListener("keydown", onKey, true);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        wrap.remove();
        focusComposer?.();
      }
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        list.querySelector("button")?.click();
      }
    };
    document.addEventListener("keydown", onKey, true);
  }

  root.ui = root.ui || {};
  root.ui.showLoadingOverlay = showLoadingOverlay;
  root.ui.removeLoadingOverlay = removeLoadingOverlay;
  root.ui.showTranslationOverlay = showTranslationOverlay;

  window.showLoadingOverlay = showLoadingOverlay;
  window.removeLoadingOverlay = removeLoadingOverlay;
  window.showTranslationOverlay = showTranslationOverlay;
})();
