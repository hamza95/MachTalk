// ==UserScript==
// @name         WhatsApp Web Translator
// @namespace    http://yourdomain.com/
// @version      1.0
// @description  Detects selected English text in WhatsApp Web and suggests Spanish translations with contextual nuance.
// @match        https://web.whatsapp.com/*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // 🌐 CONFIG

  const OPENAI_API_KEY = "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";

  // 🔍 Observe DOM for the message input
  function detectAndInterceptEnterKey() {
    const observer = new MutationObserver(() => {
      const textarea = Array.from(document.querySelectorAll('div[contenteditable="true"][role="textbox"]'))
        .find(el => el.getAttribute('aria-label')?.toLowerCase().includes('type a message'));

      if (textarea && !textarea.dataset.interceptorAttached) {
        textarea.dataset.interceptorAttached = "true";

        textarea.addEventListener("keydown", (e) => {
          if (e.key.toLowerCase() === "a" && e.ctrlKey) {
            e.preventDefault();

            setTimeout(async () => {
              const message = window.getSelection().toString().trim();
              if (message && isEnglish(message)) {
                showLoadingOverlay();

                try {
                  const translation = await fetchTranslation(message);
                  removeLoadingOverlay();
                  showTranslationOverlay(message, translation, textarea);
                } catch (err) {
                  console.error("❌ Translation error:", err);
                  removeLoadingOverlay();
                }
              }
            }, 0);
          }
        }, true);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // 🔠 Basic check: is text long enough to be a sentence?
  function isEnglish(text) {
    return text.split(" ").length >= 2;
  }

  // 🤖 Get translation suggestions from OpenAI
  async function fetchTranslation(text) {

const prompt = `
You are a bilingual translation assistant helping to evaluate translation quality in real-world conversation contexts.

Your task is:
- Internally perform a round-trip translation to detect any conceptual issues (do not include it in your output).
- Understand the real meaning and context of what the person is trying to say, especially for idioms, slang, or untranslatable expressions.
- Provide 2–3 natural, idiomatic Spanish translations of the input that convey the same intent, even if the literal words change.
- Each translation must be followed by a detailed explanation (no more than 600 characters).
- Keep the tone and form of each explanation distinct: formal, informal, regional, humorous, etc.
- Avoid redundant commentary. Only include essential notes per version.
- Format each entry exactly as follows:

1. [Spanish translation]  
   (Long explanation in English)

2. [Spanish translation]  
   (Long explanation in English)

3. [Spanish translation]  
   (Long explanation in English)

For example:
Input: "I’d say don’t get your rabbit cooked"
Interpretation: This means "don’t let people take advantage of you."
Output: Provide 2–3 Spanish translations that express this idea naturally (e.g., “No dejes que se aprovechen de ti”).

Apply this to the following input:
"${text}"
`.trim();




    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-nano",
        messages: [
          { role: "system", content: "You are a translation assistant." },
          { role: "user", content: prompt }
        ]
      })
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    return data.choices[0].message.content;
  }

  // 🎨 Loading spinner
  function showLoadingOverlay() {
    removeLoadingOverlay();
    const overlay = document.createElement("div");
    overlay.id = "loading-overlay";
    overlay.style = `
  position:fixed;
  bottom:120px;
  right:30px;
  padding:12px 20px;
  background:#f0f0f0;
  border-radius:8px;
  z-index:99999;
  font-size:14px;
  display:flex;
  align-items:center;
  gap:8px;
  color:#111;
`;
    overlay.innerHTML = `<span style='width:14px;height:14px;border:2px solid #ccc;border-top:2px solid #111;border-radius:50%;animation:spin 1s linear infinite;'></span><span>Translating message...</span>`;

    const style = document.createElement('style');
    style.innerHTML = `@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;
    document.head.appendChild(style);
    document.body.appendChild(overlay);
  }

  function removeLoadingOverlay() {
    const overlay = document.getElementById("loading-overlay");
    if (overlay) overlay.remove();
  }

  // 🗨️ Translation UI
  function showTranslationOverlay(original, translation, textarea) {
    removeOverlay();
    const overlay = document.createElement("div");
    overlay.id = "translator-overlay";
    overlay.style = `position:fixed;bottom:100px;right:20px;width:400px;max-height:550px;overflow:auto;background:#fff;color:#111;padding:20px;border-radius:12px;box-shadow:0 6px 16px rgba(0,0,0,0.25);z-index:99999;font-family:sans-serif;font-size:14px;`;

    overlay.innerHTML = `
      <div style="margin-bottom:16px;"><strong>🗣️ Original:</strong><br><em>${original}</em></div>
      <div><strong>💡 Suggestions:</strong></div>
    `;

    const options = translation.trim().split(/\n(?=\d+\.\s)/);
    options.forEach(opt => {
      const [line, ...rest] = opt.trim().split("\n");
      const text = line.replace(/^\d+\.\s*/, "").trim();
      const explanation = rest.join(" ").replace(/^\(|\)$/g, "").trim();

      const block = document.createElement("div");
      block.style = `
    margin-top: 16px;
    padding: 14px 16px;
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    background: #ffffff;
    box-shadow: 0 1px 4px rgba(0,0,0,0.04);
    transition: box-shadow 0.2s ease-in-out;
  `;
      block.onmouseover = () => block.style.boxShadow = "0 2px 6px rgba(0,0,0,0.1)";
      block.onmouseout = () => block.style.boxShadow = "0 1px 4px rgba(0,0,0,0.04)";

      const btn = document.createElement("button");
      btn.textContent = text;
      btn.style = `
    all: unset;
    cursor: pointer;
    font-weight: 600;
    font-size: 15px;
    color: #0056b3;
    display: block;
    margin-bottom: 8px;
    padding: 4px 0;
  `;
      btn.onmouseover = () => btn.style.textDecoration = "underline";
      btn.onmouseout = () => btn.style.textDecoration = "none";
      btn.onclick = () => {
        const cleaned = text.replace(/^['"“”]+|['"“”]+$/g, "");
        selectClearAndInsert(cleaned, 2000);
      };

      const expl = document.createElement("div");
      expl.style = `
    font-size: 13px;
    color: #555;
    line-height: 1.4;
  `;
      expl.innerHTML = `📝 <span>${explanation}</span>`;

      block.appendChild(btn);
      block.appendChild(expl);
      overlay.appendChild(block);
    });


    const cancel = document.createElement("button");
    cancel.textContent = "❌ Cancel";
    cancel.style = `margin-top:20px;float:right;background:#eee;padding:6px 12px;border:none;border-radius:6px;cursor:pointer;`;
    cancel.onclick = () => removeOverlay();
    overlay.appendChild(cancel);

    document.body.appendChild(overlay);
  }

  function removeOverlay() {
    const o = document.getElementById("translator-overlay");
    if (o) o.remove();
  }

  // ✂️ Borrar y reemplazar contenido del input
  function selectClearAndInsert(message = "holamundo", delayMs = 1000) {
    const inputBox = document.querySelector('div[contenteditable="true"][data-tab="10"]');
    if (!inputBox) return;

    inputBox.focus();
    const range = document.createRange();
    range.selectNodeContents(inputBox);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    setTimeout(() => {
      const deleted = document.execCommand('insertText', false, '');
      if (deleted) {
        inputBox.dispatchEvent(new InputEvent('input', { bubbles: true }));
        const inserted = document.execCommand('insertText', false, message);
        if (inserted) {
          inputBox.dispatchEvent(new InputEvent('input', { bubbles: true }));
        }
      }
    }, delayMs);
  }

   function detectAndTranslateCtrlK() {
    document.addEventListener("keydown", async (e) => {
      if (e.key.toLowerCase() === "k" && e.ctrlKey) {
        e.preventDefault();

        // Detectar selección o mensaje completo
        const selection = window.getSelection();
        let message = selection.toString().trim();

        if (!message) {
          // Si no hay selección, buscar el contenedor completo
          const node = selection.anchorNode && selection.anchorNode.nodeType === 3
            ? selection.anchorNode.parentElement
            : selection.anchorNode;
          const messageContainer = node ? node.closest('div.copyable-text') : null;
          message = messageContainer ? messageContainer.innerText.trim() : "";
        }

        if (!message) {
          alert("No message selected or detected.");
          return;
        }

        if (isEnglish(message)) {
          showLoadingOverlay();
          try {
            const translation = await fetchTranslation(message);
            removeLoadingOverlay();
            showTranslationOverlay(message, translation, document.querySelector('div[contenteditable="true"][role="textbox"]'));
          } catch (err) {
            console.error("❌ Translation error:", err);
            removeLoadingOverlay();
          }
        }
      }
    });
  }

  // 🚀 Start observer
  detectAndTranslateCtrlK();
  detectAndInterceptEnterKey();
})();

