(() => {
  "use strict";
  const TAG = "[WATR/hist]";
  if (window.WATR_HIST) return;

  const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  let running = false;
  let paused = false;
  let abortCtl = new AbortController();
  let uiBar = null;

  const ATTR_ORIG = "data-watr-orig";
  const ATTR_LANG = "data-watr-lang";
  const EMOJI_RE = /\p{Extended_Pictographic}/u;

  // heuristics removed: always translate to target language

  async function targetLang() {
    const u = await window.WAT_PROFILE?.getUserProfile?.();
    return String(u?.native_lang || "es").toLowerCase().startsWith("en") ? "en" : "es";
  }
  async function buildCtx() {
    const contact = await window.WAT_CONTACT?.getForActiveChat?.() || {};
    const user = await window.WAT_PROFILE?.getUserProfile?.() || {};
    return {
      contactLang: (contact.lang || "").toLowerCase(),
      contactCountry: (contact.country || "auto").toUpperCase(),
      relation: contact.relation || "",
      notes: contact.notes || "",
      userCountry: (user.country || "auto").toUpperCase()
    };
  }

  function findTextContainer(b) {
    const nodes = Array.from(b.querySelectorAll(".selectable-text"));
    if (!nodes.length) return null;
    const valid = nodes.filter(n => !n.closest("[data-testid=\"reply-to-msg-container\"]"));
    return (valid.at(-1) || nodes.at(-1)) || null;
  }
  function readText(b) {
    const c = findTextContainer(b);
    if (!c) return "";
    let raw = "";
    const isEmoji = (s) => EMOJI_RE.test(String(s || ""));
    c.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        raw += n.textContent || "";
      } else if (n.nodeType === Node.ELEMENT_NODE) {
        const alt = n.getAttribute("alt") || "";
        const aria = n.getAttribute("aria-label") || "";
        const emoji = alt || (isEmoji(aria) ? aria : "");
        raw += emoji || n.innerText || n.textContent || "";
      }
    });
    raw = raw.trim();
    if (!raw) {
      const alt = b.querySelector("img[alt]")?.getAttribute("alt") || "";
      const aria = b.querySelector("[aria-label]")?.getAttribute("aria-label") || "";
      const emoji = alt || (isEmoji(aria) ? aria : "");
      raw = emoji.trim();
    }
    if (!raw) return "";
    const lines = raw.split("\n").filter(t => !/^\d{1,2}:\d{2}(\s*[AP]\.?M\.?)?$/i.test(t.trim()));
    return lines.join("\n").trim();
  }
  function replaceText(b, tr, t) {
    const c = findTextContainer(b); if (!c) return false;
    if (!c.hasAttribute(ATTR_ORIG)) c.setAttribute(ATTR_ORIG, c.innerText || c.textContent || "");
    c.setAttribute(ATTR_LANG, t);
    c.style.whiteSpace = "pre-wrap";
    c.textContent = tr;
    return true;
  }
  function revertBubble(b) {
    const c = findTextContainer(b); if (!c) return;
    if (c.hasAttribute(ATTR_ORIG)) {
      c.textContent = c.getAttribute(ATTR_ORIG);
      c.removeAttribute(ATTR_ORIG);
    }
    c.removeAttribute(ATTR_LANG);
  }
  async function revertAll(){
    qsa('div.message-in, div.message-out, [data-testid="msg-container"]').forEach(revertBubble);
  }

  function allBubbles(){
    return qsa('div.message-in, div.message-out, [data-testid="msg-container"]');
  }
  function inViewport(el){
    const r = el.getBoundingClientRect(), vH = window.innerHeight || 0, vW = window.innerWidth || 0;
    return r.bottom > 80 && r.top < vH - 60 && r.right > 40 && r.left < vW - 40;
  }
  function visibleBubbles(){ return allBubbles().filter(n => n.offsetParent !== null && inViewport(n)); }

  function isOutgoing(b){ return !!(b.classList.contains("message-out") || b.querySelector(".message-out")); }
  function isIncoming(b){ return !!(b.classList.contains("message-in") || b.querySelector(".message-in") || (!isOutgoing(b))); }
  function lastIncomingBubble(){ const nodes = allBubbles().filter(isIncoming); return nodes.at(-1) || null; }

  function ensureUi(){
    if (uiBar && uiBar.isConnected) return uiBar;
    uiBar = document.createElement("div");
    uiBar.id = "watr_controls";
    uiBar.style = "position:fixed;right:18px;bottom:18px;z-index:2147483647;display:flex;gap:8px;pointer-events:auto;";
    uiBar.innerHTML = `
      <button id="watr_pause" style="padding:10px 12px;border-radius:10px;border:1px solid #ddd;background:#fff;cursor:pointer;pointer-events:auto">⏸ Pausa</button>
      <button id="watr_rev"  style="padding:10px 12px;border-radius:10px;border:1px solid #ddd;background:#fff;cursor:pointer;pointer-events:auto">↩︎ Revertir</button>
      <button id="watr_x"    style="padding:10px 12px;border-radius:10px;border:1px solid #ddd;background:#fff;cursor:pointer;pointer-events:auto">✕</button>
    `;
    uiBar.addEventListener("click", (ev) => {
      const id = (ev.target && (ev.target.id || ev.target.closest?.("button")?.id)) || "";
      if (!id) return;
      ev.preventDefault(); ev.stopPropagation();
      if (id === "watr_pause") {
        paused = !paused;
        const btn = uiBar.querySelector("#watr_pause");
        if (btn) btn.textContent = paused ? "▶︎ Reanudar" : "⏸ Pausa";
      } else if (id === "watr_rev") {
        revertAll();
      } else if (id === "watr_x") {
        revertAll(); stopAll("user-close");
      }
    }, true);
    document.body.appendChild(uiBar);
  }
  function removeUi(){ uiBar?.remove(); uiBar = null; }

  function stopAll(reason){
    console.log(TAG, "STOP ALL:", reason);
    running = false; paused = false;
    abortCtl.abort(); abortCtl = new AbortController();
    removeUi();
  }

  async function translatePreserve(text, targetLang, hints) {
    const translationApi = window.WAT?.translation?.history;
    if (translationApi?.translatePreserveLines) {
      return await translationApi.translatePreserveLines(text, targetLang, hints);
    }
    try {
      if (window.WAT?.resolve) {
        const svc = window.WAT.resolve("HistoryTranslationService");
        if (svc?.translatePreserveLines) {
          return await svc.translatePreserveLines({ text, targetLang, hints });
        }
      }
    } catch (err) {
      console.warn(TAG, "translatePreserve fallback", err);
    }
    return text;
  }

  async function processBubble(b, t, ctx) {
    const c = findTextContainer(b);
    if (!c) return;
    const mark = c.getAttribute(ATTR_LANG);
    if (mark === t) return;

    const raw = readText(b);
    if (!raw) return;

    try {
      const tr = await translatePreserve(raw, t, ctx);
      if (!running || abortCtl.signal.aborted) return;
      replaceText(b, tr, t);
    } catch (e) {
      console.warn(TAG, "translate error:", e);
    }
  }

  async function workerLoop(t, ctx){
    running = true; ensureUi();
    let lastHeader = document.querySelector('header')?.innerText || "";

    const convRoot = document.querySelector("[data-testid='conversation-panel']") || document.body;
    const mo = new MutationObserver(async () => {
      if (!running || paused) return;
      const lastIn = lastIncomingBubble();
      if (lastIn) await processBubble(lastIn, t, ctx);
    });
    mo.observe(convRoot, { childList: true, subtree: true });

    try {
      while (running && !abortCtl.signal.aborted) {
        if (paused) { await sleep(180); continue; }

        const nowHeader = document.querySelector('header')?.innerText || "";
        if (nowHeader !== lastHeader) { stopAll("chat-change"); break; }

        for (const b of visibleBubbles()) {
          if (!running || abortCtl.signal.aborted) break;
          await processBubble(b, t, ctx);
          await sleep(40);
        }

        const lastIn = lastIncomingBubble();
        if (lastIn) await processBubble(lastIn, t, ctx);

        await sleep(220);
      }
    } finally {
      mo.disconnect();
    }
  }

  async function startFlow(){
    stopAll("before-start-reset");
    await revertAll();
    await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing:true });

    const t = await targetLang();
    const ctx = await buildCtx();
    console.log(TAG, "start → target:", t, ctx);

    const onVis = () => { paused = document.hidden; };
    document.addEventListener("visibilitychange", onVis);

    try { await workerLoop(t, ctx); }
    finally { document.removeEventListener("visibilitychange", onVis); }
  }

  window.WATR_HIST = { startFlow, stopAll, revertAll, isRunning: () => running };
})();
