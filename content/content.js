console.log("✅ WhatsApp Translator content script loaded");
if (typeof detectAndTranslateCtrlK === "function") detectAndTranslateCtrlK();
// El atajo Cmd/Ctrl+Shift+Y llega vía background → commands-bridge.js
