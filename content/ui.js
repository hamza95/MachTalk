// =======================
// ui.js — Overlay con parser robusto
// =======================

function showLoadingOverlay() {
  removeLoadingOverlay();
  const el = document.createElement("div");
  el.id = "loading-overlay";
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
function removeLoadingOverlay(){ const el=document.getElementById("loading-overlay"); if(el) el.remove(); }

/**
 * Parser robusto:
 * - El bloque puede venir como:
 *   "1. Traducción\n   (Explicación)"
 *   "1. Traducción (Explicación)"
 * - Extrae traducción y explicación. Si no hay explicación, la deja vacía.
 */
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
      // 3) Si la explicación vino al final de la MISMA línea, la separamos.
      //    Tomamos el ÚLTIMO paréntesis al final de la línea, si es lo bastante largo para parecer explicación.
      const m = trans.match(/^(.*?)(?:\s*\(([^()]{6,})\))\s*$/);
      if (m) {
        trans = m[1].trim();
        expl = `(${m[2].trim()})`;
      }
    }

    // Limpieza de explicación: quitar paréntesis exteriores si existen
    expl = expl.replace(/^\(|\)$/g, "").trim();

    if (trans) out.push({ trans, expl });
  }
  return out;
}

function showTranslationOverlay(original, translation) {
  const { replaceComposerText } = window.WAT_HELPERS || {};
  const prev = document.getElementById("translator-overlay"); if (prev) prev.remove();

  const wrap = document.createElement("div");
  wrap.id = "translator-overlay";
  wrap.style = [
    "position:fixed;bottom:100px;right:20px;width:420px;max-height:60vh;overflow:auto;",
    "background:#fff;color:#111;padding:18px;border-radius:12px;",
    "box-shadow:0 6px 16px rgba(0,0,0,0.25);z-index:99999;",
    "font-family:sans-serif;font-size:14px;"
  ].join("");

  // Header
  const header = document.createElement("div");
  header.style = "display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;";
  header.innerHTML = `<strong style="font-size:15px">💡 Suggestions</strong>`;
  const close = document.createElement("button");
  close.textContent = "✕";
  close.style = "all:unset;cursor:pointer;font-size:16px;color:#555;padding:4px 6px;border-radius:6px;";
  close.addEventListener("click", () => wrap.remove(), { once:true });
  header.appendChild(close);
  wrap.appendChild(header);

  const list = document.createElement("div");

  // ✅ Nuevo parser robusto
  const items = parseOptions(translation);

  items.forEach(({ trans, expl }) => {
    const block = document.createElement("div");
    block.style = "margin-top:12px;padding:12px;border:1px solid #e0e0e0;border-radius:10px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.04);";

    const btn = document.createElement("button");
    btn.textContent = trans;                   // 🔹 Solo la traducción (sin explicación)
    btn.style = [
      "all:unset;cursor:pointer;font-weight:600;font-size:15px;color:#0056b3;",
      "display:block;margin-bottom:8px;line-height:1.3;word-break:break-word;"
    ].join("");
    btn.addEventListener("click", async (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      btn.disabled = true;
      await replaceComposerText(trans);
      wrap.remove();
    }, { once:true });
    block.appendChild(btn);

    if (expl) {
      const explEl = document.createElement("div");
      explEl.style = "font-size:13px;color:#555;line-height:1.4;white-space:pre-wrap;word-break:break-word;";
      explEl.textContent = `📝 ${expl}`;
      block.appendChild(explEl);
    }

    list.appendChild(block);
  });

  wrap.appendChild(list);
  document.body.appendChild(wrap);
}
