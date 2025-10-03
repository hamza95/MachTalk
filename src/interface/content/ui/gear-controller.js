(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});
  const DEFAULT_RIGHT = 18;
  const DEFAULT_BOTTOM = 88;
  const GAP = 12;
  const MIN_BOTTOM = 64;
  const MAX_BOTTOM = 320;

  function resolveHelpers() {
    try {
      return root.resolve ? root.resolve("ComposerHelpers") : null;
    } catch (err) {
      console.error("[WAT/gear] ComposerHelpers no disponible", err);
      return null;
    }
  }

  function chatIsOpen() {
    const helpers = resolveHelpers() || {};
    const composer = helpers.findComposer?.();
    return !!composer;
  }

  function findScrollBtn() {
    const selectors = [
      '[aria-label="Desplazar hasta el final"]',
      '[data-testid="scroll-to-bottom-button"]',
      '[data-testid="scroll-down"]',
      '[data-icon="ic-chevron-down-wide"]',
      '[data-icon="chevron-down"]'
    ].join(",");
    const list = Array.from(document.querySelectorAll(selectors))
      .map((el) => el.closest("button") || el)
      .filter((el) => el && el.offsetParent !== null);
    if (!list.length) return null;
    list.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const sa = (window.innerHeight - ra.bottom) + (window.innerWidth - ra.right);
      const sb = (window.innerHeight - rb.bottom) + (window.innerWidth - rb.right);
      return sa - sb;
    });
    return list[0];
  }

  function findReplyCloseBtn() {
    const xp = '//*[@id="main"]/footer/div[2]/div/div/span/div/div/div[2]/button';
    try {
      const result = document.evaluate(xp, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      const btn = result.singleNodeValue;
      if (btn && btn.offsetParent !== null) return btn;
    } catch (_) {}
    return null;
  }

  function calcBottom(el) {
    const rect = el.getBoundingClientRect();
    return (window.innerHeight - rect.top) + (rect.height || 40) + GAP;
  }

  function ensureGear() {
    let gear = document.getElementById("watc_gear_btn");
    if (gear) return gear;
    gear = document.createElement("button");
    gear.id = "watc_gear_btn";
    gear.title = "Configurar contacto";
    gear.textContent = "⚙️";
    gear.style = [
      "position:fixed",
      `right:${DEFAULT_RIGHT}px`,
      `bottom:${DEFAULT_BOTTOM}px`,
      "z-index:2147483647",
      "border:1px solid #ddd",
      "background:#fff",
      "border-radius:14px",
      "width:44px",
      "height:44px",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "font-size:18px",
      "cursor:pointer",
      "box-shadow:0 3px 10px rgba(0,0,0,.16)",
      "transition:opacity 0.2s"
    ].join(";");
    gear.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const contact = root.WAT_CONTACT;
      if (!contact?.openEditorForActiveChat) {
        alert("⚠️ No se pudo abrir el editor de contacto.");
        return;
      }
      contact.openEditorForActiveChat();
    }, true);
    document.body.appendChild(gear);
    return gear;
  }

  function positionGear() {
    const gear = ensureGear();
    if (!chatIsOpen()) {
      gear.style.opacity = "0";
      gear.style.pointerEvents = "none";
      return;
    }
    gear.style.opacity = "1";
    gear.style.pointerEvents = "auto";

    let bottom = DEFAULT_BOTTOM;
    const scrollBtn = findScrollBtn();
    if (scrollBtn) bottom = calcBottom(scrollBtn);
    const replyBtn = findReplyCloseBtn();
    if (replyBtn) bottom = Math.max(bottom, calcBottom(replyBtn));
    bottom = Math.max(MIN_BOTTOM, Math.min(MAX_BOTTOM, bottom));
    gear.style.right = `${DEFAULT_RIGHT}px`;
    gear.style.bottom = `${bottom}px`;
  }

  function installGear() {
    const gear = ensureGear();
    positionGear();

    const schedule = () => {
      if (installGear._raf) cancelAnimationFrame(installGear._raf);
      installGear._raf = requestAnimationFrame(positionGear);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    const rootNode = document.querySelector("#app") || document.body;
    const observer = new MutationObserver(schedule);
    observer.observe(rootNode, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "style", "data-testid", "aria-label", "data-icon"]
    });

    schedule();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => installGear(), { once: true });
  } else {
    installGear();
  }
})();
