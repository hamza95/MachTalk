console.log("✅ WhatsApp Translator content script loaded");

// Atajos/escuchas globales (Ctrl+K o lo que tengas) definidos en listeners-global.js
if (typeof detectAndTranslateCtrlK === "function") {
  detectAndTranslateCtrlK();
}

// Puente para Command+Shift+Y (chrome.commands) en commands-bridge.js
// (No llames detectAndInterceptEnterKey: ese venía de listeners-input.js y ya no se usa)
