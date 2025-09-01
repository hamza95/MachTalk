// content/translate-history.js
// Historial: traducir chat por scroll o selección.
// - stopAll() mata TODO (abort, cola, observers, timers, overlay).
// - Conecta AbortSignal externo a translate-one-line.js.
// - Limpia caché cuando cambias de idioma para evitar “pegues” post-cambio.

(() => {
    "use strict";
  
    const DEBUG = true;
    const log = (...a) => DEBUG && console.info("[WATR/hist]", ...a);
  
    // ===== Atributos/constantes =====
    const ATTR_TAG          = "data-watr-translated";
    const ATTR_ORIG_HTML    = "data-watr-orig-span-html";
    const ATTR_TRANS_TEXT   = "data-watr-trans-text";
    const ATTR_LOCKED       = "data-watr-locked";
  
    const ATTR_IMG_DONE     = "data-watr-img-done";
    const ATTR_IMG_ALT_ORIG = "data-watr-img-alt-orig";
    const CLS_IMG_CAPTION   = "watr-img-alt-caption";
  
    const SETTINGS_KEY = "WAT_SETTINGS";
    const MODAL_ID = "watr-flag-modal";
    const BTN_UNDO = "watr-undo-all";
    const BTN_AUTO = "watr-auto-toggle";
  
    // Rendimiento
    const CONCURRENCY = 2;
    const MAX_QUEUE   = 120;
    const MIN_TASK_SPACING_MS = 120;
    const VIEWPORT_PAD_PX = 600;
    const MAX_CHARS = 2000;
  
    // Estado
    let AUTO_MODE = false;
    let CURRENT_TARGET = "en";
    let LAST_TARGET_USED = null; // ← para detectar cambio de idioma
    let HIDE_CONTROLS = false;
    let LAST_CHAT_KEY = "";
    let LAST_TOASTED_KEY = "";
    let chatRoot = null;
  
    // Cancelación/Generations
    let generation = 0;
    let abortController = null;
  
    // Observers
    let io = null, imgMO = null, globalMO = null, headerMO = null;
  
    // Timers / idle
    let scrollTimer = null;
    let idleIntervalId = null;
  
    // ===== Utils =====
    const norm = s => String(s || "").replace(/\u00A0|\u202F/g, " ");
    const isTimestampLine = (t) => {
      const s = norm(t).trim();
      const RE_TIME = /^\d{1,2}[:.\u2236\uFF1A]\d{2}(?:\s*[ap]\.?\s*m\.?|(?:\s*[AP])M)?$/i;
      const RE_DAY  = /^(today|yesterday|ayer|hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|domingo)$/i;
      return RE_TIME.test(s) || RE_DAY.test(s) || /^\d{1,2}:\d{2}\s*[ap]\.?m\.?$/i.test(s);
    };
    const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;
    const ES_STOP  = /\b(que|de|la|el|y|a|en|no|es|si|lo|me|te|se|mi|tu|ya|pero|porque|para|con|por|esto|eso|esta|hola|gracias|quiero|puedo)\b/i;
    const EN_STOP  = /\b(the|and|or|is|are|you|your|to|of|in|that|for|it|on|this|with|be|have|has|do|does|did|hello|hi|thanks|please|try|want|need|would|could|should|like|love|i|im|i'm)\b/i;
    const tokenCount = (s) => (String(s).trim().match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g) || []).length;
  
    function detectLangWithConf(s) {
      const text = String(s || "");
      try {
        if (window.WAT_LD?.detect) {
          const r = window.WAT_LD.detect(text) || {};
          return { lang: r.lang || (ES_CHARS.test(text) ? "es" : "en"), conf: Math.max(0.0, Math.min(1.0, r.conf ?? 0.75)) };
        }
      } catch {}
      const looksES = ES_CHARS.test(text) || ES_STOP.test(text);
      const looksEN = EN_STOP.test(text) && !ES_CHARS.test(text);
      let lang = looksES ? "es" : (looksEN ? "en" : (/[A-Za-z]/.test(text) ? "en" : "es"));
      let conf = 0.7;
      if (looksES && !looksEN) conf = 0.9;
      if (looksEN && !looksES) conf = 0.85;
      const toks = tokenCount(text);
      if (toks <= 2) conf = Math.min(conf, 0.6);
      return { lang, conf };
    }
  
    function inViewportWithPad(el) {
      if (!el?.getBoundingClientRect) return false;
      const r = el.getBoundingClientRect();
      const h = window.innerHeight, w = window.innerWidth;
      return r.bottom >= -VIEWPORT_PAD_PX && r.top <= h + VIEWPORT_PAD_PX && r.right >= 0 && r.left <= w;
    }
  
    // ===== Settings =====
    async function getTargetLang() {
      return new Promise((resolve) => {
        chrome.storage.local.get(SETTINGS_KEY, (loc) => {
          const localVal = loc?.[SETTINGS_KEY]?.targetLang;
          if (localVal) return resolve(localVal.toLowerCase());
          try {
            chrome.storage.sync.get(SETTINGS_KEY, r =>
              resolve((r?.[SETTINGS_KEY]?.targetLang || "en").toLowerCase())
            );
          } catch { resolve("en"); }
        });
      });
    }
    function setTargetLangThrottled(lang) {
      const key = SETTINGS_KEY;
      const now = Date.now();
      const stampKey = "__watr_last_write";
      const last = setTargetLangThrottled[stampKey] || 0;
      if (now - last < 20000) return;
      setTargetLangThrottled[stampKey] = now;
      chrome.storage.local.get(key, r => {
        const cur = r?.[key] || {};
        if (cur.targetLang === lang) return;
        chrome.storage.local.set({ [key]: { ...cur, targetLang: String(lang).toLowerCase() } }, () => {});
      });
    }
  
    // ===== Toast =====
    function toast(msg, ms = 900) {
      let t = document.getElementById("watr-toast");
      if (!t) {
        t = document.createElement("div");
        t.id = "watr-toast";
        Object.assign(t.style, {
          position: "fixed", left: "50%", top: "14px", transform: "translateX(-50%)",
          background: "rgba(0,0,0,.85)", color: "#fff", padding: "8px 12px",
          borderRadius: "10px", zIndex: 999999, fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,Arial",
          fontSize: "12px", pointerEvents: "none", opacity: "0", transition: "opacity .18s ease"
        });
        document.body.appendChild(t);
      }
      t.textContent = msg;
      t.style.opacity = "1";
      clearTimeout(t._timer);
      t._timer = setTimeout(() => (t.style.opacity = "0"), ms);
    }
  
    // ===== chatRoot / scope =====
    function guessChatRootBySelectors() {
      return document.querySelector('[data-testid="conversation-panel-body"]') ||
             document.querySelector('[data-testid="conversation-panel-messages"]') ||
             document.querySelector('main [data-testid="conversation-panel"]') ||
             document.querySelector('main[role="main"] section') ||
             document.querySelector('#main') ||
             document.querySelector('main[role="main"]');
    }
    function guessChatRootByBubble() {
      const bubble = document.querySelector('[data-testid="msg-container"], div.copyable-text, div[role="row"], div[data-id]');
      if (!bubble) return null;
      let p = bubble.parentElement;
      while (p && p !== document.body) {
        const cs = getComputedStyle(p);
        const scrollable = /(auto|scroll)/.test(cs.overflowY || cs.overflow || "");
        if (scrollable && p.scrollHeight > p.clientHeight + 10) return p;
        p = p.parentElement;
      }
      return null;
    }
    function getChatRoot() { return guessChatRootBySelectors() || guessChatRootByBubble(); }
    function currentChatKey() {
      const url = location.href.replace(/#.*$/, "");
      const titleEl =
        document.querySelector('[data-testid="conversation-info-header"] [title]') ||
        document.querySelector('header [title]') ||
        document.querySelector('[data-testid="conversation-header"] [title]');
      const title = titleEl ? (titleEl.getAttribute("title") || titleEl.textContent || "").trim() : "";
      return `${url}||${title}`;
    }
    function scopeChanged() {
      const newRoot = getChatRoot();
      const newKey  = currentChatKey();
      const changed = (newRoot && newRoot !== chatRoot) || (newKey && newKey !== LAST_CHAT_KEY);
      if (newRoot) chatRoot = newRoot;
      if (newKey)  LAST_CHAT_KEY = newKey;
      return changed;
    }
  
    // ===== DOM helpers =====
    function allBubbles() {
      if (!chatRoot) return [];
      const set = new Set();
      chatRoot.querySelectorAll('[data-testid="msg-container"], div.copyable-text, div[role="row"], div[data-id]')
        .forEach(el => set.add(el));
      return Array.from(set);
    }
    function textRoot(b) {
      return b.querySelector?.('[data-testid="msg-container"] .copyable-text') ||
             b.querySelector?.('div.copyable-text') || b;
    }
    function textSpan(b) {
      const root = textRoot(b);
      if (!root) return null;
      return root.querySelector('span[dir], div[dir]');
    }
    function isPureMedia(b) {
      if (textSpan(b)) return false;
      if (b.querySelector('img[alt]:not([alt=""])')) return false;
      if (b.querySelector("audio, video, img")) return true;
      if (b.querySelector('[data-testid*="audio"], [data-testid*="ptt"], [data-testid*="image"], [data-testid*="media"], [data-icon="audio"]')) return true;
      return false;
    }
    function bubbleText(b) {
      const span = textSpan(b);
      if (!span) return "";
      const txt = norm((span.innerText || "").replace(/\r\n/g, "\n")).replace(/\n{3,}/g, "\n\n").trim();
      return txt.split("\n").map(L => {
        const s = L.trim(); if (!s) return "";
        return isTimestampLine(s) ? "" : s;
      }).filter(Boolean).join("\n");
    }
    function writeTextSpan(bubble, text) {
      const span = textSpan(bubble);
      if (!span) return;
      while (span.firstChild) span.removeChild(span.firstChild);
      const lines = String(text || "").split("\n");
      lines.forEach((line, i) => {
        span.appendChild(document.createTextNode(line));
        if (i < lines.length - 1) span.appendChild(document.createElement("br"));
      });
    }
  
    // ===== Locks =====
    const locks = new Map();
    const lockObservers = new Set();
    function lockBubble(bubble) {
      const span = textSpan(bubble);
      if (!span || span.getAttribute(ATTR_LOCKED) === "1") return;
      const obs = new MutationObserver(() => {
        const want = bubble.getAttribute(ATTR_TRANS_TEXT);
        if (!want) return;
        const cur = norm((span.innerText || "").replace(/\r\n/g, "\n")).trim();
        if (norm(cur) !== norm(want).trim()) writeTextSpan(bubble, want);
      });
      try { obs.observe(span, { childList: true, subtree: true, characterData: true }); } catch {}
      locks.set(span, obs);
      lockObservers.add(obs);
      span.setAttribute(ATTR_LOCKED, "1");
    }
    function unlockBubble(bubble) {
      const span = textSpan(bubble);
      if (!span) return;
      const obs = locks.get(span);
      if (obs) { try { obs.disconnect(); } catch {} lockObservers.delete(obs); }
      locks.delete(span);
      span.removeAttribute?.(ATTR_LOCKED);
    }
  
    // ===== Texto aplicar/revertir =====
    function markProcessedNoChange(bubble) { bubble.setAttribute(ATTR_TAG, "1"); }
    function applyTranslation(bubble, translated) {
      const span = textSpan(bubble);
      if (!span) return;
      if (!span.hasAttribute(ATTR_ORIG_HTML)) span.setAttribute(ATTR_ORIG_HTML, span.innerHTML);
      writeTextSpan(bubble, translated);
      bubble.setAttribute(ATTR_TRANS_TEXT, translated);
      bubble.setAttribute(ATTR_TAG, "1");
      lockBubble(bubble);
      ensureControls();
    }
    function revertBubble(bubble) {
      if (bubble?.hasAttribute(ATTR_TAG)) {
        const span = textSpan(bubble);
        unlockBubble(bubble);
        if (span && span.hasAttribute(ATTR_ORIG_HTML)) {
          span.innerHTML = span.getAttribute(ATTR_ORIG_HTML) || "";
          span.removeAttribute(ATTR_ORIG_HTML);
        }
        bubble.removeAttribute(ATTR_TAG);
        bubble.removeAttribute(ATTR_TRANS_TEXT);
      }
      revertAllImageAltsInBubble(bubble);
    }
  
    // ===== Imágenes alt/caption =====
    function createCaptionEl(text) {
      const cap = document.createElement("div");
      cap.className = CLS_IMG_CAPTION;
      Object.assign(cap.style, {
        marginTop: "6px",
        lineHeight: "1.3",
        fontSize: "14px",
        color: "rgba(0,0,0,.9)",
        whiteSpace: "pre-wrap",
        wordBreak: "break-word"
      });
      cap.textContent = text;
      return cap;
    }
    function translateAllImageAltsInBubbleSyncDom(bubble, translatedMap) {
      const imgs = bubble.querySelectorAll('img[alt]:not([alt=""])');
      imgs.forEach(img => {
        const orig = (img.getAttribute("alt") || "").trim();
        if (!orig) return;
        const tr = translatedMap.get(orig);
        if (!tr) return;
        if (!img.hasAttribute(ATTR_IMG_ALT_ORIG)) img.setAttribute(ATTR_IMG_ALT_ORIG, orig);
        img.setAttribute("alt", tr);
        const next = img.nextElementSibling;
        if (!(next && next.classList?.contains(CLS_IMG_CAPTION))) {
          img.insertAdjacentElement("afterend", createCaptionEl(tr));
        } else {
          next.textContent = tr;
        }
        img.setAttribute(ATTR_IMG_DONE, "1");
      });
    }
    function revertAllImageAltsInBubble(bubble) {
      const imgs = bubble.querySelectorAll(`img[${ATTR_IMG_ALT_ORIG}]`);
      imgs.forEach(img => {
        const orig = img.getAttribute(ATTR_IMG_ALT_ORIG);
        if (orig != null) img.setAttribute("alt", orig);
        img.removeAttribute(ATTR_IMG_ALT_ORIG);
        img.removeAttribute(ATTR_IMG_DONE);
        const next = img.nextElementSibling;
        if (next && next.classList?.contains(CLS_IMG_CAPTION)) next.remove();
      });
    }
    function allViewportImagesWithAlt() {
      if (!chatRoot) return [];
      const arr = [];
      chatRoot.querySelectorAll('img[alt]:not([alt=""])').forEach(img => {
        if (inViewportWithPad(img)) arr.push(img);
      });
      return Array.from(new Set(arr));
    }
  
    // ===== Skip mismo idioma =====
    function shouldSkipAsSameLanguage(text, target) {
      const det = detectLangWithConf(text);
      return det.lang === target && det.conf >= 0.8 && tokenCount(text) >= 3;
    }
  
    // ===== Cancelación / Generations =====
    function startGeneration() {
      generation++;
      try { abortController?.abort(); } catch {}
      abortController = new AbortController();
      try { window.setTranslationAbortSignal?.(abortController.signal); } catch {}
    }
    function cancelAllRequests() {
      try { abortController?.abort(); } catch {}
      abortController = new AbortController();
      window.setTranslationAbortSignal?.(abortController.signal);
    }
  
    // ===== IO/Observers =====
    const inView = new WeakSet();
    function ensureBubblesIO() {
      if (io) try { io.disconnect(); } catch {}
      io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          const b = e.target;
          if (!chatRoot?.contains(b)) return;
          if (e.isIntersecting) inView.add(b); else inView.delete(b);
        });
        enqueueVisible();
      }, { root: null, threshold: 0.01 });
      allBubbles().forEach(b => { if (!isPureMedia(b)) io.observe(b); });
    }
  
    function ensureImagesMO() {
      if (imgMO) try { imgMO.disconnect(); } catch {}
      imgMO = new MutationObserver((muts) => {
        if (!AUTO_MODE) return;
        let found = false;
        muts.forEach(m => {
          m.addedNodes && m.addedNodes.forEach(node => {
            if (!(node instanceof HTMLElement)) return;
            if (!chatRoot?.contains(node)) return;
            if (node.tagName === "IMG" && node.hasAttribute("alt") && node.getAttribute("alt").trim() && inViewportWithPad(node)) found = true;
            node.querySelectorAll?.('img[alt]:not([alt=""])').forEach(img => { if (inViewportWithPad(img)) found = true; });
          });
        });
        if (found) translateLooseImages(CURRENT_TARGET);
      });
      try { imgMO.observe(chatRoot || document.body, { childList: true, subtree: true }); } catch {}
    }
  
    function ensureAntiRepaintMO() {
      if (globalMO) try { globalMO.disconnect(); } catch {}
      globalMO = new MutationObserver((muts) => {
        muts.forEach(m => {
          m.addedNodes && m.addedNodes.forEach(node => {
            if (!(node instanceof HTMLElement)) return;
            if (!chatRoot?.contains(node)) return;
            node.querySelectorAll?.(`[${ATTR_TAG}]`).forEach(b => {
              const want = b.getAttribute(ATTR_TRANS_TEXT);
              if (want) writeTextSpan(b, want);
            });
          });
        });
      });
      try { globalMO.observe(chatRoot || document.body, { childList: true, subtree: true }); } catch {}
    }
  
    // ===== Cola =====
    const queue = [];
    let active = 0, lastRun = 0;
    function clearQueue() { queue.length = 0; active = 0; lastRun = 0; }
    function pushTask(fn){
      if (queue.length >= MAX_QUEUE) queue.shift();
      queue.push(fn); pump();
    }
    function pump(){
      if (!queue.length || active >= CONCURRENCY) return;
      const now = performance.now();
      const wait = Math.max(0, MIN_TASK_SPACING_MS - (now - lastRun));
      setTimeout(() => {
        if (!queue.length || active >= CONCURRENCY) return;
        const fn = queue.shift();
        active++; lastRun = performance.now();
        const myGen = generation;
        Promise.resolve().then(() => {
          if (!AUTO_MODE) return;
          if (myGen !== generation) return;
          return fn();
        }).catch(()=>{}).finally(() => {
          active--;
          (window.requestIdleCallback ? requestIdleCallback(pump, { timeout: 800 }) : setTimeout(pump, 0));
        });
      }, wait);
    }
    function enqueueVisible(){
      if (!AUTO_MODE) return;
      const bubbles = allBubbles();
      const near = bubbles.filter(b => !isPureMedia(b) && !b.hasAttribute(ATTR_TAG) && inViewportWithPad(b));
      const also = bubbles.filter(b => inView.has(b) && !b.hasAttribute(ATTR_TAG) && !isPureMedia(b));
      const targets = [...new Set([...near, ...also])].slice(0, 48);
      targets.forEach(b => pushTask(async () => translateOne(b, CURRENT_TARGET, generation)));
      translateLooseImages(CURRENT_TARGET);
    }
  
    // ===== Scroll/Idle =====
    function attachScroll() {
      window.addEventListener("scroll", onScroll, { passive: true });
      if (!idleIntervalId) {
        idleIntervalId = setInterval(() => { if (AUTO_MODE) enqueueVisible(); }, 1100);
      }
    }
    function detachScroll() {
      window.removeEventListener("scroll", onScroll, { passive: true });
      if (scrollTimer) { clearTimeout(scrollTimer); scrollTimer = null; }
      if (idleIntervalId) { clearInterval(idleIntervalId); idleIntervalId = null; }
    }
    function onScroll() {
      if (!AUTO_MODE) return;
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(enqueueVisible, 120);
    }
  
    // ===== STOP ALL =====
    function disconnectAllObservers() {
      try { io?.disconnect(); } catch {}
      try { imgMO?.disconnect(); } catch {}
      try { globalMO?.disconnect(); } catch {}
      try { headerMO?.disconnect(); } catch {}
      lockObservers.forEach((mo) => { try { mo.disconnect(); } catch {} });
      lockObservers.clear();
      io = imgMO = globalMO = null;
    }
    function hideControls() {
      document.getElementById(BTN_UNDO)?.remove();
      document.getElementById(BTN_AUTO)?.remove();
    }
    function stopAll(reason = "manual") {
      AUTO_MODE = false;
      // abort actual + invalida generaciones anteriores
      cancelAllRequests();
      startGeneration();
      // cola + scroll + observers
      clearQueue();
      detachScroll();
      disconnectAllObservers();
      // overlay fuera
      try { window.removeLoadingOverlay?.(); } catch {}
      if (reason !== "resume") hideControls();
      log("STOP ALL:", reason);
    }
  
    // ===== Traducción de una burbuja =====
    async function translateOne(b, target, myGen){
      try{
        if (!chatRoot?.contains(b)) return;
        if (myGen !== generation) return;
        const txt = bubbleText(b).slice(0, MAX_CHARS);
        if (!txt) return;
  
        if (typeof window.fetchTranslationOneLine !== "function" ||
            typeof window.fetchTranslationPreserveLines !== "function") {
          console.warn("[WATR/hist] Falta translate-one-line.js");
          return;
        }
  
        if (shouldSkipAsSameLanguage(txt, target)) {
          markProcessedNoChange(b);
          return;
        }
  
        const multiline = /\n|^[\-\u2022•\*]\s+/m.test(txt);
        let translated = "";
        if (multiline) translated = await window.fetchTranslationPreserveLines(txt, target);
        else           translated = await window.fetchTranslationOneLine(txt, target);
  
        if (myGen !== generation) return;
        if (translated) applyTranslation(b, translated);
      } catch(e){
        if (String(e?.name || e?.message) === "AbortError") return;
        console.warn("[WATR/hist] one:", e);
      }
    }
  
    // ===== Controles =====
    function fabStyle() {
      return {
        position: "fixed", right: "14px", zIndex: 999999,
        padding: "8px 12px", border: "1px solid #ccc", borderRadius: "10px",
        background: "#fff", cursor: "pointer", boxShadow: "0 6px 18px rgba(0,0,0,.15)",
        fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,Arial", fontSize: "12px"
      };
    }
    function addCloseX(btn){
      const x = document.createElement("span");
      x.textContent = "×";
      Object.assign(x.style, { marginLeft:"8px", padding:"0 4px", borderRadius:"6px", color:"#666", fontWeight:"600", cursor:"pointer" });
      x.title = "Cerrar";
      x.addEventListener("click", (ev) => {
        ev.stopPropagation();
        HIDE_CONTROLS = true;
        hideControls();
      });
      btn.appendChild(x);
    }
    function createUndoBtn(){
      const b = document.createElement("button");
      b.id = BTN_UNDO;
      Object.assign(b.style, fabStyle());
      b.style.bottom = "14px";
      b.textContent = "↺ Revertir todo";
      b.addEventListener("click", () => {
        stopAll("revert");
        if (chatRoot) {
          chatRoot.querySelectorAll(`[${ATTR_TAG}]`).forEach(bu => revertBubble(bu));
          chatRoot.querySelectorAll(`img[${ATTR_IMG_ALT_ORIG}]`).forEach(img => {
            const orig = img.getAttribute(ATTR_IMG_ALT_ORIG);
            if (orig != null) img.setAttribute("alt", orig);
            img.removeAttribute(ATTR_IMG_ALT_ORIG);
            img.removeAttribute(ATTR_IMG_DONE);
            const next = img.nextElementSibling;
            if (next && next.classList?.contains(CLS_IMG_CAPTION)) next.remove();
          });
        }
        toast("Revertido.");
      });
      addCloseX(b);
      return b;
    }
    function createAutoBtn(){
      const b = document.createElement("button");
      b.id = BTN_AUTO;
      Object.assign(b.style, fabStyle());
      b.style.bottom = "54px";
      b.textContent = "⏸ Pausar auto";
      b.addEventListener("click", () => {
        if (AUTO_MODE) {
          stopAll("pause");
          b.textContent = "▶ Reanudar auto";
          toast("Auto pausado y solicitudes canceladas.");
        } else {
          startGeneration();
          AUTO_MODE = true;
          b.textContent = "⏸ Pausar auto";
          enqueueVisible();
          attachScroll();
        }
      });
      addCloseX(b);
      return b;
    }
    function showControls() {
      if (HIDE_CONTROLS) return;
      if (!document.getElementById(BTN_UNDO)) document.body.appendChild(createUndoBtn());
      if (!document.getElementById(BTN_AUTO)) document.body.appendChild(createAutoBtn());
    }
    const controlsKeeper = new MutationObserver(() => {
      if (HIDE_CONTROLS) return;
      const anyTranslated = chatRoot && (chatRoot.querySelector(`[${ATTR_TAG}]`) || chatRoot.querySelector(`.${CLS_IMG_CAPTION}`));
      if (AUTO_MODE || anyTranslated) showControls();
    });
    try { controlsKeeper.observe(document.body, { childList: true, subtree: true }); } catch {}
    function ensureControls(){
      if (HIDE_CONTROLS) return;
      const anyTranslated = chatRoot && (chatRoot.querySelector(`[${ATTR_TAG}]`) || chatRoot.querySelector(`.${CLS_IMG_CAPTION}`));
      if (AUTO_MODE || anyTranslated) showControls();
    }
  
    // ===== Cambio de chat / navegación =====
    function checkChatChange({ force=false, announce=false } = {}) {
      const changed = force ? scopeChanged() : scopeChanged();
      if (!changed) return false;
  
      stopAll("chat-change");
  
      // Preparar nuevos observers
      ensureBubblesIO();
      ensureImagesMO();
      ensureAntiRepaintMO();
  
      const auto = document.getElementById(BTN_AUTO);
      if (auto) auto.textContent = "▶ Reanudar auto";
      HIDE_CONTROLS = false;
  
      if (announce && LAST_CHAT_KEY !== LAST_TOASTED_KEY) {
        toast("Chat cambiado: auto en pausa y vista restaurada.");
        LAST_TOASTED_KEY = LAST_CHAT_KEY;
      }
      return true;
    }
  
    const _pushState = history.pushState;
    history.pushState = function() {
      const r = _pushState.apply(this, arguments);
      setTimeout(() => checkChatChange({ force:true, announce:true }), 120);
      return r;
    };
    window.addEventListener("popstate", () => setTimeout(() => checkChatChange({ force:true, announce:true }), 120));
  
    headerMO = new MutationObserver(() => checkChatChange({ announce:false }));
    try { headerMO.observe(document.body, { childList: true, subtree: true }); } catch {}
  
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") stopAll("tab-hidden");
    });
  
    setInterval(() => {
      const key = currentChatKey();
      if (key !== LAST_CHAT_KEY) checkChatChange({ force:true, announce:false });
      else if (!getChatRoot())    checkChatChange({ force:true, announce:false });
    }, 1500);
  
    setTimeout(() => { scopeChanged(); }, 200);
  
    // ===== Modal banderas =====
    async function chooseTargetLang() {
      document.getElementById(MODAL_ID)?.remove();
      const saved = await getTargetLang();
  
      return new Promise((resolve) => {
        const modal = document.createElement("div");
        modal.id = MODAL_ID;
        Object.assign(modal.style, {
          position: "fixed", inset: "0", background: "rgba(0,0,0,.35)", zIndex: 1000000,
          display: "flex", alignItems: "center", justifyContent: "center"
        });
  
        const card = document.createElement("div");
        Object.assign(card.style, {
          background: "#fff", padding: "16px", borderRadius: "12px",
          boxShadow: "0 10px 24px rgba(0,0,0,.25)", width: "320px",
          fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,Arial", color: "#111"
        });
        card.innerHTML = `
          <div style="font-weight:600; font-size:15px; margin-bottom:10px;">Elegir idioma objetivo</div>
          <div style="display:flex; gap:8px; margin-bottom:8px;">
            <button data-lang="es" class="watr-flag" style="flex:1; padding:10px; border:1px solid #ddd; border-radius:8px; background:#fff; cursor:pointer; font-size:18px;">🇪🇸 ES</button>
            <button data-lang="en" class="watr-flag" style="flex:1; padding:10px; border:1px solid #ddd; border-radius:8px; background:#fff; cursor:pointer; font-size:18px;">🇺🇸 EN</button>
          </div>
          <details id="watr-more" style="font-size:12px; color:#444; margin-top:6px;">
            <summary style="cursor:pointer; outline:none;">Más opciones</summary>
            <div style="margin-top:8px; display:flex; gap:6px; align-items:center;">
              <span style="opacity:.7;">Código:</span>
              <input id="watr-lang-input" placeholder="en / es / pt-BR…" style="flex:1; padding:6px 8px; border:1px solid #ccc; border-radius:8px;" value="${saved || "en"}">
              <button id="watr-use" style="padding:6px 10px; border:1px solid #0a84ff; color:#fff; background:#0a84ff; border-radius:8px; cursor:pointer;">Usar</button>
            </div>
          </details>
        `;
        modal.appendChild(card);
        document.body.appendChild(modal);
  
        function pick(lang){
          setTargetLangThrottled(lang);
          modal.remove();
          resolve(lang);
        }
        Array.from(card.querySelectorAll(".watr-flag"))
          .forEach(btn => btn.addEventListener("click", () => pick(btn.dataset.lang)));
  
        card.querySelector("#watr-use").addEventListener("click", () => {
          const val = (card.querySelector("#watr-lang-input").value || "").trim().toLowerCase();
          if (!val) return; pick(val);
        });
  
        const onKey = (e) => { if (e.key === "Escape"){ e.preventDefault(); modal.remove(); resolve(null); } };
        window.addEventListener("keydown", onKey, { once: true, capture: true });
        modal.addEventListener("click", (e) => { if (e.target === modal) { modal.remove(); resolve(null); } }, { once:true });
      });
    }
  
    // ===== Flow principal =====
    async function startFlow(){
      if (!chatRoot) chatRoot = getChatRoot();
      if (!chatRoot) { toast("No encontré el chat actual."); return; }
  
      const selection = getSelectedBubbles();
  
      const choice = await chooseTargetLang(); if (!choice) return;
      CURRENT_TARGET = (choice || (await getTargetLang()) || "en").toLowerCase();
  
      // Si cambió el idioma respecto a la última ejecución, limpamos caché de histórico del idioma previo
      if (LAST_TARGET_USED && LAST_TARGET_USED !== CURRENT_TARGET) {
        try { window.watrClearHistCache?.("all"); } catch {}
      }
      LAST_TARGET_USED = CURRENT_TARGET;
  
      // Reinicia ciclo limpio y enchufa la señal externa
      stopAll("before-start");
      startGeneration(); // crea nuevo abortController y lo pasa a translate-one-line.js
      HIDE_CONTROLS = false;
  
      ensureBubblesIO();
      ensureImagesMO();
      ensureAntiRepaintMO();
  
      if (selection.length) {
        window.showLoadingOverlay?.();
        const slice = selection.filter(b => !isPureMedia(b)).slice(0, 140);
        const myGen = generation;
        for (const b of slice) {
          const txt = bubbleText(b);
          if (!txt) continue;
          if (shouldSkipAsSameLanguage(txt, CURRENT_TARGET)) { markProcessedNoChange(b); continue; }
          const multiline = /\n|^[\-\u2022•\*]\s+/m.test(txt);
          let translated = "";
          if (multiline) translated = await window.fetchTranslationPreserveLines(txt.slice(0, MAX_CHARS), CURRENT_TARGET);
          else           translated = await window.fetchTranslationOneLine(txt.slice(0, MAX_CHARS), CURRENT_TARGET);
          if (generation !== myGen) break;
          if (translated) applyTranslation(b, translated);
        }
        window.removeLoadingOverlay?.();
        ensureControls();
        toast(`Selección traducida a ${CURRENT_TARGET.toUpperCase()}.`);
        return;
      }
  
      window.showLoadingOverlay?.();
      const firstBatch = allBubbles().filter(b => !isPureMedia(b) && inViewportWithPad(b)).slice(0, 48);
      log("kickstart bubbles:", firstBatch.length);
      const myGen = generation;
      for (const b of firstBatch) {
        if (generation !== myGen) break;
        await translateOne(b, CURRENT_TARGET, myGen);
      }
      await translateLooseImages(CURRENT_TARGET);
      window.removeLoadingOverlay?.();
  
      AUTO_MODE = true;
      attachScroll();
      ensureControls();
      toast(`Traduciendo a ${CURRENT_TARGET.toUpperCase()} (chat actual)…`);
    }
  
    // ===== Selección → burbujas =====
    function getSelectedBubbles() {
      const sel = window.getSelection && window.getSelection();
      if (!sel || sel.isCollapsed) return [];
      if (!chatRoot) return [];
      let range;
      try { range = sel.getRangeAt(0); } catch { return []; }
      if (!chatRoot.contains(range.commonAncestorContainer)) return [];
      const rect = range.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return [];
      const bubbles = allBubbles().filter(b => {
        const r = b.getBoundingClientRect();
        if (!r) return false;
        return !(r.right < rect.left || r.left > rect.right || r.bottom < rect.top || r.top > rect.bottom);
      });
      return bubbles;
    }
  
    // ===== Bootstrap / Atajos =====
    setTimeout(() => { scopeChanged(); }, 200);
  
    window.addEventListener("keydown", (e) => {
      const isMac = /Mac|iPhone|iPad/i.test(navigator.platform) || (navigator.userAgentData && /mac/i.test(navigator.userAgentData.platform || ""));
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;
  
      if (cmdOrCtrl && e.shiftKey && (e.key === "K" || e.key === "k")) {
        e.preventDefault(); e.stopPropagation();
        startFlow(); return;
      }
      if (cmdOrCtrl && e.shiftKey && (e.key === "U" || e.key === "u")) {
        e.preventDefault(); e.stopPropagation();
        stopAll("shortcut-revert");
        if (chatRoot) {
          chatRoot.querySelectorAll(`[${ATTR_TAG}]`).forEach(b => revertBubble(b));
          chatRoot.querySelectorAll(`img[${ATTR_IMG_ALT_ORIG}]`).forEach(img => {
            const orig = img.getAttribute(ATTR_IMG_ALT_ORIG);
            if (orig != null) img.setAttribute("alt", orig);
            img.removeAttribute(ATTR_IMG_ALT_ORIG);
            img.removeAttribute(ATTR_IMG_DONE);
            const next = img.nextElementSibling;
            if (next && next.classList?.contains(CLS_IMG_CAPTION)) next.remove();
          });
        }
        toast("Revertido.");
        return;
      }
    }, true);
  
    // ===== Traducción de imágenes sueltas (viewport) =====
    async function translateLooseImages(target) {
      if (!chatRoot) return;
      const imgs = allViewportImagesWithAlt();
      if (!imgs.length) return;
  
      const byBubble = new Map();
      imgs.forEach(img => {
        if (img.getAttribute(ATTR_IMG_DONE) === "1") return;
        const alt = (img.getAttribute("alt") || "").trim();
        if (!alt) return;
        const bubble = img.closest('[data-testid="msg-container"], div.copyable-text, div[role="row"], div[data-id]') || chatRoot;
        if (!byBubble.has(bubble)) byBubble.set(bubble, []);
        byBubble.get(bubble).push({ img, alt });
      });
  
      const uniqTexts = Array.from(new Set(imgs.map(i => (i.getAttribute("alt") || "").trim()).filter(Boolean)));
      if (!uniqTexts.length) return;
  
      const translatedMap = new Map();
      const myGen = generation;
      for (const t of uniqTexts) {
        if (!AUTO_MODE || myGen !== generation) return;
        try {
          if (shouldSkipAsSameLanguage(t, target)) { translatedMap.set(t, t); continue; }
          const tr = await window.fetchTranslationOneLine(t, target);
          if (myGen !== generation) return;
          translatedMap.set(t, tr || t);
        } catch(e) {
          if (String(e?.name || e?.message) === "AbortError") return;
          translatedMap.set(t, t);
        }
      }
  
      byBubble.forEach((arr, bubble) => {
        if (myGen !== generation) return;
        translateAllImageAltsInBubbleSyncDom(bubble, translatedMap);
      });
  
      ensureControls();
    }
  
  })();
  