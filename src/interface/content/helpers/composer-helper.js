(() => {
  "use strict";

  const ns = window.WAT_INTERFACE || (window.WAT_INTERFACE = {});

  function createComposerHelpers({ langDetector }) {
    const detector = langDetector || { detect: () => ({ lang: "en" }), isProbablyEnglish: (s) => /^[\x00-\x7F]+$/.test(String(s || "")), isProbablySpanish: () => false };

    const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;
    const TAG = "[WAT/helpers]";
    let writing = false;

    const normSpaces = (s) => (s || "").replace(/\u200B|\u00A0/g, " ");
    const stripTrailing = (s) => String(s).replace(/\s+$/, "");
    const sameText = (a, b) => stripTrailing(normSpaces(a)) === stripTrailing(normSpaces(b));

    function removeOverlay() {
      const node = document.getElementById("translator-overlay");
      if (node) node.remove();
    }

    function getAllVisibleContentEditables() {
      return Array.from(document.querySelectorAll('div[contenteditable="true"]')).filter((el) => el.offsetParent !== null);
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
          all.sort((a, b) => (b.clientHeight * b.clientWidth) - (a.clientHeight * a.clientWidth));
          el = all[0];
        }
      }
      return el && el.offsetParent !== null ? el : null;
    }

    function getComposerText(el) {
      return stripTrailing(normSpaces(el?.innerText || el?.textContent || ""));
    }

    function focusComposer() {
      try {
        const el = findComposer();
        el?.focus();
      } catch {}
    }

    function beforeinput(el, type, data = "") {
      try {
        el.dispatchEvent(new InputEvent("beforeinput", { inputType: type, data, bubbles: true, cancelable: true, composed: true }));
      } catch {}
    }

    function input(el, data = "") {
      try {
        el.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true, data }));
      } catch {}
    }

    function endComposition(el) {
      try {
        el.dispatchEvent(new Event("compositionend", { bubbles: true }));
      } catch {}
    }

    function clearComposerHard(el) {
      try {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
        beforeinput(el, "deleteByCut", "");
        beforeinput(el, "deleteContentBackward", "");
        range.deleteContents();
        sel.removeAllRanges();
      } catch {}
      while (el.firstChild) el.removeChild(el.firstChild);
      el.innerHTML = "";
      input(el, "");
    }

    function simulatePaste(el, text) {
      try {
        const dt = new DataTransfer();
        dt.setData("text/plain", String(text));
        const evt = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt });
        el.dispatchEvent(evt);
      } catch {}
      beforeinput(el, "insertFromPaste", String(text));
      input(el, String(text));
    }

    function insertLinesDom(el, text) {
      const frag = document.createDocumentFragment();
      const parts = String(text).replace(/\r\n/g, "\n").split("\n");
      for (let i = 0; i < parts.length; i++) {
        if (parts[i].length) frag.appendChild(document.createTextNode(parts[i]));
        frag.appendChild(document.createElement("br"));
      }
      el.appendChild(frag);
      input(el, text);
    }

    async function replaceComposerText(message) {
      if (writing) return false;
      writing = true;
      try {
        const el = findComposer();
        if (!el) {
          console.warn(TAG, "composer not found");
          return false;
        }
        const wantRaw = String(message);
        const goal = stripTrailing(normSpaces(wantRaw));

        el.focus();
        endComposition(el);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        clearComposerHard(el);

        let ok = false;
        try {
          const inserted = document.execCommand("insertText", false, wantRaw);
          await new Promise((resolve) => requestAnimationFrame(resolve));
          ok = inserted && sameText(getComposerText(el), goal);
        } catch {}

        if (!ok) {
          clearComposerHard(el);
          simulatePaste(el, wantRaw);
          await new Promise((resolve) => requestAnimationFrame(resolve));
          ok = sameText(getComposerText(el), goal);
        }

        if (!ok) {
          clearComposerHard(el);
          insertLinesDom(el, wantRaw);
          await new Promise((resolve) => requestAnimationFrame(resolve));
          ok = sameText(getComposerText(el), goal);
        }

        try {
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        } catch {}

        return ok;
      } catch (err) {
        console.warn(TAG, "replaceComposerText error", err);
        return false;
      } finally {
        writing = false;
      }
    }

    function detectLanguage(text) {
      const res = detector.detect(text);
      return res.lang;
    }

    return {
      removeOverlay,
      findComposer,
      getComposerText,
      replaceComposerText,
      focusComposer,
      isProbablyEnglish: detector.isProbablyEnglish,
      isProbablySpanish: detector.isProbablySpanish,
      detectLanguage
    };
  }

  ns.createComposerHelpers = ns.createComposerHelpers || createComposerHelpers;
})();
