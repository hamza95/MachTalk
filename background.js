// background.js (MV3 service worker)
chrome.commands.onCommand.addListener(async (command) => {
    if (command !== "translate_current") return;
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) return;
      chrome.tabs.sendMessage(tab.id, { type: "TRANSLATE_CURRENT_MESSAGE" }, () => void 0);
    } catch (e) {
      console.warn("[bg] onCommand error:", e);
    }
  });
  