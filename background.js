"use strict";

if (typeof window === "undefined" && typeof self !== "undefined") {
  self.window = self;
}

try {
  importScripts(
    "src/infra/runtime/container.js",
    "src/infra/logging/logger.js",
    "src/shared/events/event-bus.js",
    "src/infra/storage/storage-driver.js",
    "src/infra/storage/storage-repository.js",
    "src/domain/auth/api-token.js",
    "src/domain/auth/user-account.js",
    "src/domain/auth/user-registration.js",
    "src/domain/auth/errors.js",
    "src/infra/auth/auth-repository.js",
    "src/infra/auth/mongodb-auth-repository.js",
    "src/infra/database/mongodb-connection.js",
    "src/app/auth/auth-events.js",
    "src/app/auth/auth-service.js",
    "src/app/auth/api-auth-service.js",
    "src/domain/profile/user-profile.js",
    "src/domain/profile/contact-profile.js",
    "src/infra/profile/profile-repository.js",
    "src/app/profile/profile-events.js",
    "src/app/profile/profile-service.js",
    "src/domain/translation/translation-intent.js",
    "src/infra/translation/openai-adapter.js",
    "src/app/translation/translation-service.js",
    "src/app/translation/history-translation-service.js",
    "src/bootstrap/register-core.js",
    "src/bootstrap/register-auth.js",
    "src/bootstrap/register-mongodb.js",
    "src/bootstrap/register-profile.js",
    "src/bootstrap/register-translation.js",
    "src/bootstrap/expose.js"
  );
} catch (err) {
  console.warn("[bg] No se pudo precargar bootstrap", err);
}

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
