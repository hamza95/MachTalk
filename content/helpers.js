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

// Señales FUERTES (poco ambiguas)
const ES_STRONG = /\b(hola|gracias|por\s+favor|disculpa|perd[oó]n|buenos|buenas|estoy|est[aá]s|est[aá]|soy|eres|quiero|puedo|tengo|usted|ustedes|vos|vosotros)\b/i;

// Frases cortas muy comunes en ES (sin tildes)
const ES_COMMON_SHORT = /\b(no\s+pasa\s+nada|no\s+hay\s+problema(s)?|de\s+nada|qué\s+tal|que\s+tal|como\s+estas|como\s+esta|buen\s+d[ií]a|buenas\s+tardes|buenas\s+noches)\b/i;

// Léxico español poco ambiguo (amplía con jerga regional)
const ES_LEX = /\b(mucho|mucha|muchos|muchas|pasa|nada|problema|sucede|vale|listo|oye|anda|pues|faena|chamba|curro|laburo|pega|brete|jale)\b/i;

// Stopwords españolas ≥3 letras
const ES_LONG = /\b(porque|tamb[ií]en|entonces|cuando|donde|ahora|siempre|nunca|sobre|despu[eé]s|antes|tod[oau]s?)\b/i;

// Stopwords inglés ≥3 letras + contracciones
const EN_STOP  = /\b(the|and|for|you|your|with|have|has|should|would|could|really|maybe|hello|thanks|please|because|going|gonna|wanna|need|want|will|been|were|just|from|into|about|around|between|before|after|always|never|today|tomorrow)\b/i;
const EN_CONTR = /\b(i'm|you're|he's|she's|it's|we're|they're|i've|you've|we've|they've|can't|won't|don't|doesn't|isn't|aren't|didn't|hasn't|haven't)\b/i;

function tokenCount(s){ return (String(s).trim().match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g) || []).length; }
function asciiOnly(s){ return /^[\x00-\x7F]+$/.test(String(s)); }

function isProbablySpanish(s) {
  const t = String(s || "");
  if (ES_CHARS.test(t)) return true;
  if (ES_STRONG.test(t)) return true;
  if (ES_COMMON_SHORT.test(t)) return true;
  if (tokenCount(t) >= 2 && (ES_LEX.test(t) || ES_LONG.test(t))) return true; // ✅ jerga + “mucha/mucho…”
  return false;
}
function isProbablyEnglish(s) {
  const t = String(s || "");
  let score = 0;
  if (EN_STOP.test(t)) score += 2;
  if (EN_CONTR.test(t)) score += 1;
  if (!ES_CHARS.test(t) && /[A-Za-z]/.test(t)) score += 1;
  if (asciiOnly(t) && tokenCount(t) >= 2 && !isProbablySpanish(t)) return true;
  return score >= 2;
}
function detectLanguage(s) {
  try {
    if (window.WAT_LD && typeof window.WAT_LD.detect === "function") {
      const r = window.WAT_LD.detect(s || "");
      // 🧠 Estrategia de desempate usando contexto guardado por chat (opcional)
      // TODO: si quieres, guarda el último idioma por chat en chrome.storage y úsalo si r.conf < 0.65
      return r.lang; // "es" | "en"
    }
  } catch {}
  // fallback a la heurística previa si algo falla
  return isProbablySpanish(s) ? "es" : "en";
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
