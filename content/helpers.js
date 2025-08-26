// =======================
// helpers.js — EN/ES robusto + select-all + paste real (no duplicaciones)
// =======================
const DEBUG = true;
const TAG = "[WAT/helpers]";
let WRITING = false; // 🔒 evita doble inserción

const log  = (...a) => DEBUG && console.log(TAG, ...a);
const warn = (...a) => DEBUG && console.warn(TAG, ...a);

// ---------- Utils básicos ----------
function removeOverlay(){ const o=document.getElementById("translator-overlay"); if(o) o.remove(); }
const norm = s => (s || "").replace(/\u200B|\u00A0/g, " ");

// ---------- Detección EN/ES robusta ----------
const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;
const ES_STRONG = /\b(hola|buenos|buenas|soy|estoy|gracias|por\s+favor|quería|quisiera|disculpa|perdón|usted|ustedes|vos|vosotros)\b/i;
const ES_STOP  = /\b(que|de|la|el|y|a|en|no|es|si|lo|me|te|se|mi|tu|ya|pero|porque|para|con|por|esto|eso|esta|está|eres|soy|muy|mas|más|también|tienes|tengo)\b/i;
const EN_STOP  = /\b(the|and|or|is|are|you|your|to|of|in|that|for|it|on|this|with|be|have|has|had|do|does|did|not|just|really|maybe|hello|hi|thanks|please|try|trying|want|need|will|would|could|should|like|love|i|im|i'm)\b/i;

function tokenCount(s){ return (String(s).trim().match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g) || []).length; }
function asciiOnly(s){ return /^[\x00-\x7F]+$/.test(String(s)); }

function isProbablySpanish(s) {
  const t = String(s || "");
  if (ES_CHARS.test(t)) return true;                        // tildes/¿¡ → español
  if (ES_STRONG.test(t)) return true;                       // señales fuertes (hola, soy, por favor…)
  if (ES_STOP.test(t) && tokenCount(t) >= 2) return true;   // ≥2 tokens con stopwords ES
  return false;
}

function isProbablyEnglish(s) {
  const t = String(s || "");
  let score = 0;
  if (EN_STOP.test(t)) score += 2;                          // señales EN
  if (!ES_CHARS.test(t) && /[A-Za-z]/.test(t)) score += 1;  // ascii + letras
  // Regla robusta: si es ASCII y ≥2 palabras y NO parece ES → asume EN
  if (asciiOnly(t) && tokenCount(t) >= 2 && !isProbablySpanish(t)) return true;
  return score >= 2;
}

function detectLanguage(s) {
  const es = isProbablySpanish(s);
  const en = isProbablyEnglish(s);
  if (es && !en) return "es";
  if (en && !es) return "en";
  // Empate: prioriza ES si hay señales fuertes; luego acentos; luego heurística ASCII
  if (ES_STRONG.test(s || "")) return "es";
  if (ES_CHARS.test(s || "")) return "es";
  if (asciiOnly(s) && tokenCount(s) >= 2) return "en";
  return "en";
}

// ---------- localizar el composer ----------
function getAllVisibleContentEditables() {
  return Array.from(document.querySelectorAll('div[contenteditable="true"]'))
    .filter(el => el.offsetParent !== null);
}
function findComposer() {
  const ae = document.activeElement;
  if (ae) {
    const c = ae.closest?.('div[contenteditable="true"]');
    if (c && c.isConnected && c.offsetParent !== null) return c;
  }
  let el = document.querySelector('[data-testid="conversation-compose-box-input"] div[contenteditable="true"]');
  if (!el) el = document.querySelector('footer div[contenteditable="true"][data-tab]');
  if (!el) el = Array.from(document.querySelectorAll('div[contenteditable="true"][aria-placeholder]')).find(n=>n.offsetParent!==null);
  if (!el) {
    const all = getAllVisibleContentEditables();
    if (all.length) {
      all.sort((a,b)=>(b.clientHeight*b.clientWidth)-(a.clientHeight*a.clientWidth));
      el = all[0];
    }
  }
  return (el && el.offsetParent !== null) ? el : null;
}
function getComposerText(el){ return norm(el?.innerText || el?.textContent || ""); }

// ---------- selección/caret ----------
function selectAll(el) {
  try { document.execCommand("selectAll", false, null); } catch {}
  const sel = window.getSelection(); const r = document.createRange();
  try{
    if (el.firstChild) r.setStartBefore(el.firstChild); else r.setStart(el,0);
    if (el.lastChild)  r.setEndAfter(el.lastChild);    else r.setEnd(el,0);
  }catch{ r.selectNodeContents(el); }
  sel.removeAllRanges(); sel.addRange(r);
}
function setCaretToEnd(el){ try{ const s=window.getSelection(), r=document.createRange(); r.selectNodeContents(el); r.collapse(false); s.removeAllRanges(); s.addRange(r);}catch{} }

// ---------- eventos que Lexical entiende ----------
function beforeinput(el, type, data="") {
  try { el.dispatchEvent(new InputEvent("beforeinput", { inputType:type, data, bubbles:true, cancelable:true, composed:true })); } catch {}
}
function input(el, data="") {
  try { el.dispatchEvent(new InputEvent("input", { bubbles:true, composed:true, data })); } catch {}
}
function endComposition(el){ try{ el.dispatchEvent(new Event("compositionend", { bubbles:true })); }catch{} }

// ---------- paste real ----------
async function saveClipboard() { try { return await navigator.clipboard.readText(); } catch { return null; } }
async function writeClipboard(text) { try { await navigator.clipboard.writeText(String(text)); } catch {} }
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

// ---------- reemplazo exacto (atómico) ----------
async function replaceComposerText(message) {
  if (WRITING) { warn("locked; skipping"); return false; }
  WRITING = true;
  try {
    const el = findComposer();
    if (!el) { warn("composer not found"); return false; }

    const want = String(message);  // NO trim
    el.focus();
    endComposition(el);

    const prevClip = await saveClipboard();
    await writeClipboard(want);

    selectAll(el);
    let pasted = false;
    try { pasted = document.execCommand("paste"); } catch { pasted = false; }
    if (!pasted) simulatePaste(el, want);

    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    let now = getComposerText(el);

    if (now !== want) {
      beforeinput(el, "deleteByCut", ""); beforeinput(el, "deleteContentBackward", ""); input(el, "");
      selectAll(el);
      try { pasted = document.execCommand("paste"); } catch { pasted = false; }
      if (!pasted) simulatePaste(el, want);
      await new Promise(r=>requestAnimationFrame(r));
      now = getComposerText(el);
    }

    if (now !== want) {
      while (el.firstChild) el.removeChild(el.firstChild);
      el.textContent = want;
      input(el, want);
      await new Promise(r=>requestAnimationFrame(r));
    }

    setCaretToEnd(el);

    if (prevClip !== null) setTimeout(()=>navigator.clipboard.writeText(prevClip).catch(()=>{}), 120);

    return getComposerText(el) === want;
  } catch (e) {
    console.warn(TAG, "replaceComposerText error:", e);
    return false;
  } finally {
    WRITING = false; // 🔓
  }
}

// Exponer helpers globales
window.WAT_HELPERS = {
  removeOverlay,
  findComposer,
  getComposerText,
  replaceComposerText,
  // Detección
  isProbablyEnglish,
  isProbablySpanish,
  detectLanguage
};
