(() => {
  "use strict";

  const ns = window.WAT_INTERFACE || (window.WAT_INTERFACE = {});
  const root = window.WAT || (window.WAT = {});

  function createHistoryFlow({ translationService }) {
    if (!translationService) throw new Error("[WAT/history-flow] translationService requerido");

    const TAG = "[WATR/hist]";
    const qsa = (s, root = document) => Array.from(root.querySelectorAll(s));
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    let running = false;
    let paused = false;
    let abortCtl = new AbortController();
    let uiBar = null;

    const ATTR_ORIG = "data-watr-orig";
    const ATTR_LANG = "data-watr-lang";
    const EMOJI_RE = /\p{Extended_Pictographic}/u;

    async function fetchUserProfile() {
      try {
        if (window.WAT_PROFILE?.getUserProfile) {
          const profile = await window.WAT_PROFILE.getUserProfile();
          if (profile) return profile;
        }
      } catch (err) {
        console.warn("[WATR/hist] Perfil por WAT_PROFILE falló", err);
      }

      try {
        if (root.resolve) {
          const service = root.resolve("ProfileService");
          if (service?.getUserProfile) {
            const entity = await service.getUserProfile();
            if (entity) {
              return typeof entity.toJSON === "function" ? entity.toJSON() : entity;
            }
          }
        }
      } catch (err) {
        console.warn("[WATR/hist] Perfil por ProfileService falló", err);
      }

      try {
        if (root.resolve) {
          const repo = root.resolve("UserProfileStorage");
          if (repo?.read) {
            const stored = await repo.read();
            if (stored) return stored;
          }
        }
      } catch (err) {
        console.warn("[WATR/hist] Perfil por storage falló", err);
      }

      try {
        const KEY = "WAT_SETTINGS";
        if (chrome?.storage?.sync?.get) {
          const data = await new Promise((resolve) => {
            try {
              chrome.storage.sync.get(KEY, (res) => resolve(res?.[KEY] || {}));
            } catch {
              resolve({});
            }
          });
          if (data && (data.nativeLang || data.userLang || data.targetLang)) {
            return {
              native_lang: data.nativeLang || data.userLang || data.targetLang,
              lang: data.nativeLang || data.userLang || data.targetLang,
              country: data.userCountry || data.country || "auto",
              about: ""
            };
          }
        }
      } catch (err) {
        console.warn("[WATR/hist] Perfil por sync falló", err);
      }

      return {};
    }

    function normalizeLang(code) {
      const value = String(code || "").trim().toLowerCase();
      if (!value || value === "auto") return "";
      return value;
    }

    async function buildCtx() {
      try {
        const contact = await window.WAT_CONTACT?.getForActiveChat?.() || {};
        const user = await fetchUserProfile() || {};
        const preferredLang = normalizeLang(user.native_lang || user.lang) || "";
        return {
          contactLang: (contact.lang || "").toLowerCase(),
          contactCountry: (contact.country || "auto").toUpperCase(),
          relation: contact.relation || "",
          notes: contact.notes || "",
          userCountry: ((user.country || contact.userCountry || "auto")).toUpperCase(),
          userLang: preferredLang || ""
        };
      } catch {
        return {};
      }
    }

    function findTextContainer(bubble) {
      const nodes = Array.from(bubble.querySelectorAll(".selectable-text"));
      if (!nodes.length) return null;
      const valid = nodes.filter((node) => !node.closest('[data-testid="reply-to-msg-container"]'));
      return (valid.at(-1) || nodes.at(-1)) || null;
    }

    function readText(bubble) {
      const container = findTextContainer(bubble);
      if (!container) return "";
      let raw = "";
      const isEmoji = (s) => EMOJI_RE.test(String(s || ""));
      container.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          raw += node.textContent || "";
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const alt = node.getAttribute("alt") || "";
          const aria = node.getAttribute("aria-label") || "";
          const emoji = alt || (isEmoji(aria) ? aria : "");
          raw += emoji || node.innerText || node.textContent || "";
        }
      });
      raw = raw.trim();
      if (!raw) {
        const alt = bubble.querySelector("img[alt]")?.getAttribute("alt") || "";
        const aria = bubble.querySelector("[aria-label]")?.getAttribute("aria-label") || "";
        const emoji = alt || (isEmoji(aria) ? aria : "");
        raw = emoji.trim();
      }
      if (!raw) return "";
      const lines = raw.split("\n").filter((t) => !/^\d{1,2}:\d{2}(\s*[AP]\.?M\.?)?$/i.test(t.trim()));
      return lines.join("\n").trim();
    }

    function replaceText(bubble, translation, lang) {
      const container = findTextContainer(bubble);
      if (!container) return false;
      if (!container.hasAttribute(ATTR_ORIG)) container.setAttribute(ATTR_ORIG, container.innerText || container.textContent || "");
      container.setAttribute(ATTR_LANG, lang);
      container.style.whiteSpace = "pre-wrap";
      container.textContent = translation;
      return true;
    }

    function revertBubble(bubble) {
      const container = findTextContainer(bubble);
      if (!container) return;
      if (container.hasAttribute(ATTR_ORIG)) {
        container.textContent = container.getAttribute(ATTR_ORIG);
        container.removeAttribute(ATTR_ORIG);
      }
      container.removeAttribute(ATTR_LANG);
    }

    async function revertAll() {
      qsa('div.message-in, div.message-out, [data-testid="msg-container"]').forEach(revertBubble);
    }

    function allBubbles() {
      return qsa('div.message-in, div.message-out, [data-testid="msg-container"]');
    }

    function inViewport(el) {
      const rect = el.getBoundingClientRect();
      const vH = window.innerHeight || 0;
      const vW = window.innerWidth || 0;
      return rect.bottom > 80 && rect.top < vH - 60 && rect.right > 40 && rect.left < vW - 40;
    }

    function visibleBubbles() {
      return allBubbles().filter((node) => node.offsetParent !== null && inViewport(node));
    }

    function isIncoming(bubble) {
      return !!(bubble.classList.contains("message-in") || bubble.querySelector(".message-in") || (!bubble.classList.contains("message-out") && !bubble.querySelector(".message-out")));
    }

    function lastIncomingBubble() {
      const nodes = allBubbles().filter(isIncoming);
      return nodes.at(-1) || null;
    }

    function ensureUi() {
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
        const target = ev.target.closest("button");
        if (!target) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (target.id === "watr_pause") {
          paused = !paused;
          target.textContent = paused ? "▶︎ Reanudar" : "⏸ Pausa";
        } else if (target.id === "watr_rev") {
          revertAll();
        } else if (target.id === "watr_x") {
          revertAll();
          stopAll("user-close");
        }
      }, true);
      document.body.appendChild(uiBar);
      return uiBar;
    }

    function removeUi() {
      uiBar?.remove();
      uiBar = null;
    }

    function stopAll(reason) {
      console.log(TAG, "STOP ALL:", reason);
      running = false;
      paused = false;
      abortCtl.abort();
      abortCtl = new AbortController();
      removeUi();
    }

    async function translatePreserve(text, hints) {
      try {
        const targetLang = normalizeLang(hints?.userLang) || undefined;
        return await translationService.translatePreserveLines(text, targetLang, hints);
      } catch (err) {
        console.warn(TAG, "translatePreserve fallback", err);
        return text;
      }
    }

    async function processBubble(bubble, hints) {
      if (!isIncoming(bubble)) return;
      const container = findTextContainer(bubble);
      if (!container) return;
      const mark = container.getAttribute(ATTR_LANG);
      if (mark === "translated") return;

      const raw = readText(bubble);
      if (!raw) return;

      try {
        const translated = await translatePreserve(raw, hints);
        if (!running || abortCtl.signal.aborted) return;
        replaceText(bubble, translated, "translated");
      } catch (err) {
        console.warn(TAG, "translate error", err);
      }
    }

    async function workerLoop(hints) {
      running = true;
      ensureUi();
      let lastHeader = document.querySelector("header")?.innerText || "";

      const convRoot = document.querySelector("[data-testid='conversation-panel']") || document.body;
      const mo = new MutationObserver(async () => {
        if (!running || paused) return;
        const lastIn = lastIncomingBubble();
        if (lastIn) await processBubble(lastIn, hints);
      });
      mo.observe(convRoot, { childList: true, subtree: true });

      try {
        while (running && !abortCtl.signal.aborted) {
          if (paused) {
            await sleep(180);
            continue;
          }

          const nowHeader = document.querySelector("header")?.innerText || "";
          if (nowHeader !== lastHeader) {
            stopAll("chat-change");
            break;
          }

          for (const bubble of visibleBubbles()) {
            if (!running || abortCtl.signal.aborted) break;
            await processBubble(bubble, hints);
            if (!running || abortCtl.signal.aborted) break;
            await sleep(40);
          }

          const lastIn = lastIncomingBubble();
          if (lastIn) await processBubble(lastIn, hints);

          if (!running || abortCtl.signal.aborted) break;
          await sleep(220);
        }
      } finally {
        mo.disconnect();
      }
    }

    async function startFlow() {
      stopAll("before-start-reset");
      await revertAll();
      await window.WAT_CONTACT?.ensureForActiveChat?.({ forceIfMissing: true });

      const hints = await buildCtx();
      console.log(TAG, "start → hints:", hints);

      const onVis = () => {
        paused = document.hidden;
      };
      document.addEventListener("visibilitychange", onVis);

      try {
        await workerLoop(hints);
      } finally {
        document.removeEventListener("visibilitychange", onVis);
      }
    }

    return {
      startFlow,
      stopAll,
      revertAll,
      isRunning: () => running
    };
  }

  ns.createHistoryFlow = ns.createHistoryFlow || createHistoryFlow;
})();
