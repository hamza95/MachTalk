// =======================
// helpers.js — reemplazo atómico anti-doble + multilínea estable (menos parpadeo)
// =======================
const DEBUG = true;
const TAG = "[WAT/helpers]";
let WRITING = false;

const log  = (...a) => DEBUG && console.log(TAG, ...a);
const warn = (...a) => DEBUG && console.warn(TAG, ...a);

// ---------- Utils ----------
function removeOverlay(){ const o=document.getElementById("translator-overlay"); if(o) o.remove(); }
const normSpaces = s => (s || "").replace(/\u200B|\u00A0/g, " ");
const stripTrailing = s => String(s).replace(/\s+$/,"");
const sameText = (a,b) => stripTrailing(normSpaces(a)) === stripTrailing(normSpaces(b));

// ---------- Detección mínima (expuesta por compatibilidad) ----------
const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;
function isProbablySpanish(s){ return ES_CHARS.test(String(s||"")); }
function isProbablyEnglish(s){
  const text = String(s || "");
  try {
    const res = window.WAT_LD?.detect?.(text);
    if (res?.lang) return res.lang === "en";
  } catch {}
  return !ES_CHARS.test(text);
}
function detectLanguage(s){ return isProbablySpanish(s) ? "es" : "en"; }

// ---------- localizar el composer ----------
function getAllVisibleContentEditables() {
  return Array.from(document.querySelectorAll('div[contenteditable="true"]'))
    .filter(el => el.offsetParent !== null);
}
function findComposer() {
  let el = document.querySelector('[data-testid="conversation-compose-box-input"] div[contenteditable="true"]');
  if (!el) el = document.querySelector('footer [role="textbox"][contenteditable="true"]');
  if (!el) el = document.querySelector('footer div[contenteditable="true"][data-tab]');
  if (!el) {
    const ae = document.activeElement;
    const c = ae?.closest?.('div[contenteditable="true"]');
    if (c && c.offsetParent !== null) el = c;
  }
  if (!el) {
    const all = getAllVisibleContentEditables();
    if (all.length) {
      all.sort((a,b)=>(b.clientHeight*b.clientWidth)-(a.clientHeight*a.clientWidth));
      el = all[0];
    }
  }
  return (el && el.offsetParent !== null) ? el : null;
}
function getComposerText(el){
  return stripTrailing(normSpaces(el?.innerText || el?.textContent || ""));
}
function focusComposer(){ try{ const el=findComposer(); el?.focus(); }catch{} }

// ---------- eventos ----------
function beforeinput(el, type, data="") {
  try { el.dispatchEvent(new InputEvent("beforeinput", { inputType:type, data, bubbles:true, cancelable:true, composed:true })); } catch {}
}
function input(el, data="") {
  try { el.dispatchEvent(new InputEvent("input", { bubbles:true, composed:true, data })); } catch {}
}
function endComposition(el){ try{ el.dispatchEvent(new Event("compositionend", { bubbles:true })); }catch{} }

// ---------- helpers internos ----------
function clearComposerHard(el) {
  try {
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(el);
    sel.removeAllRanges(); sel.addRange(r);
    // Borrado por eventos primero
    beforeinput(el, "deleteByCut", "");
    beforeinput(el, "deleteContentBackward", "");
    r.deleteContents();
    sel.removeAllRanges();
  } catch {}
  // fallback
  while (el.firstChild) el.removeChild(el.firstChild);
  el.innerHTML = "";
  input(el, "");
}

function simulatePaste(el, text) {
  try {
    const dt = new DataTransfer();
    dt.setData("text/plain", String(text));
    const evt = new ClipboardEvent("paste", { bubbles:true, cancelable:true, clipboardData: dt });
    el.dispatchEvent(evt);
  } catch {}
  beforeinput(el, "insertFromPaste", String(text));
  input(el, String(text));
}

function insertLinesDom(el, text) {
  const frag = document.createDocumentFragment();
  const parts = String(text).replace(/\r\n/g,"\n").split("\n");
  for (let i=0;i<parts.length;i++){
    if (parts[i].length) frag.appendChild(document.createTextNode(parts[i]));
    frag.appendChild(document.createElement("br"));
  }
  el.appendChild(frag);
  input(el, text);
}

// ---------- reemplazo exacto (anti-doble y multilínea) ----------
async function replaceComposerText(message) {
  if (WRITING) { warn("locked; skipping"); return false; }
  WRITING = true;
  try {
    const el = findComposer();
    if (!el) { warn("composer not found"); return false; }

    const wantRaw = String(message);
    const goal = stripTrailing(normSpaces(wantRaw));

    el.focus();
    endComposition(el);

    // Hacemos TODO dentro de un solo frame para reducir “parpadeo”
    await new Promise(r=>requestAnimationFrame(r));
    clearComposerHard(el);

    // Intento 1: insertText
    let ok = false;
    try {
      const inserted = document.execCommand("insertText", false, wantRaw);
      await new Promise(r=>requestAnimationFrame(r));
      ok = inserted && sameText(getComposerText(el), goal);
    } catch {}

    // Intento 2: paste simulado
    if (!ok) {
      clearComposerHard(el);
      simulatePaste(el, wantRaw);
      await new Promise(r=>requestAnimationFrame(r));
      ok = sameText(getComposerText(el), goal);
    }

    // Intento 3: DOM <br> por línea
    if (!ok) {
      clearComposerHard(el);
      insertLinesDom(el, wantRaw);
      await new Promise(r=>requestAnimationFrame(r));
      ok = sameText(getComposerText(el), goal);
    }

    // Cursor al final
    try{
      const s=window.getSelection(), r=document.createRange();
      r.selectNodeContents(el); r.collapse(false); s.removeAllRanges(); s.addRange(r);
    }catch{}

    if (!ok) warn("final mismatch; slight spacing may differ");
    return ok;
  } catch (e) {
    console.warn(TAG, "replaceComposerText error:", e);
    return false;
  } finally {
    WRITING = false;
  }
}

// Exponer helpers
window.WAT_HELPERS = {
  removeOverlay,
  findComposer,
  getComposerText,
  replaceComposerText,
  focusComposer,
  isProbablyEnglish,
  isProbablySpanish,
  detectLanguage
};
