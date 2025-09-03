"use strict";

chrome.commands.onCommand.addListener(async (command) => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id) return;

    if (command === "translate_current") {
      chrome.tabs.sendMessage(tab.id, { type: "TRANSLATE_CURRENT_MESSAGE" });
    } else if (command === "translate_history") {
      chrome.tabs.sendMessage(tab.id, { type: "TRANSLATE_HISTORY_NOW" });
    }
  } catch (e) {
    console.error("[bg] commands error:", e);
  }
});

chrome.runtime.onInstalled.addListener(() => {
  console.log("[bg] Installed/updated.");
});
