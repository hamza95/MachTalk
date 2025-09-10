# AGENTS

## Project Objective
WhatsApp Web Translator is a Chrome extension that adds an AI‑powered contextual translator to WhatsApp Web. It leverages OpenAI’s chat completions API to provide inline translations and alternatives for messages.

## Architecture
- **Chrome Extension layout** with `manifest.json` defining background, content, and popup scripts.
- **Background script** (`background.js`) listens for keyboard shortcuts through `chrome.commands` and relays actions to the active tab.
- **Content scripts** in `content/` are modular IIFEs. Each module exposes features via `window.WAT_*` namespaces (e.g., `WAT_HELPERS`, `WAT_CONTACT`). Modules interact with the WhatsApp DOM, provide UI overlays, and call the translator.
- **Popup** (`popup/`) manages settings such as the OpenAI API key.
- No bundler is used; scripts are loaded individually and communicate through shared globals.

## Key Components
- `background.js` – handles extension commands and messaging.
- `content/listeners-global.js` – global hotkeys (Ctrl/Cmd+Shift+K/Y) and gear button UI.
- `content/helpers.js` – DOM utilities for finding and updating the message composer.
- `content/translator.js` – main translation flow using OpenAI; respects contact profiles and user settings stored in `chrome.storage`.
- Other `content/` modules provide lazy loading, contact profile storage, translation history, and UI helpers (`ui.js`, `translate-history.js`, etc.).
- `popup/` – HTML/CSS/JS for settings popup.
- Legacy or experimental scripts (e.g., `*.safe.js`, `listener-*.js`) may remain for reference but are not always active.

## Conventions & Patterns
- Vanilla JavaScript with `"use strict"`.
- 2‑space indentation, semicolons, and double quotes.
- Modules wrapped in IIFEs; expose only required functions on `window.WAT_*` objects.
- Use `async/await` with `try/catch`; log with clear tags like `[WAT/...].`
- When touching the WhatsApp DOM, always null-check elements and keep operations idempotent to minimize flicker.

## Complex Feature Notes
- `content/translator.js` depends on `WAT_CONTACT`, `WAT_PROFILE`, and helper modules. Ensure these scripts load before invoking translator functions.
- Translation requests require a valid OpenAI API key. The key is pulled from `chrome.storage.sync`; a fallback key exists for development.
- History translation and other advanced flows rely on lazy modules (`lazy-load.js`, `translate-history.js`). Call provided `ensure*` functions before using them.

## Navigation Guide
- **Entry points**: `background.js`, `content/content.js`, and `popup/popup.js`.
- **Core logic**: `content/` directory – translator, helpers, profile store, UI, and listeners.
- **Configuration & assets**: `manifest.json`, `icon.png`, `popup/`.
- **Tests**: none currently. Future test files should live beside the code they verify.

## Workflow
1. Follow the conventions above when adding or modifying code.
2. Run available checks:
   - `npm test` (if a `package.json` with tests exists).
   - `npm run lint` (if defined).
3. Manually test by loading the unpacked extension in Chrome.
4. Commit using clear, concise messages.
