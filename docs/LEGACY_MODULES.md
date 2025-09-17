# Legacy Module Audit

| Module | Status | Notes / Next Steps |
| --- | --- | --- |
| `content/helpers.js` | **Keep for now** | Core DOM helpers for composer (focus, replace text). Wrap later as `ComposerHelperService` so content UI can import via DI. |
| `content/lang-detector.js` | **Keep** | Lightweight offline detector (`window.WAT_LD.detect`). Used by helpers/bridges; can remain global until separeted into a shared service. |
| `content/profile-store.js` | **Shim** | Already proxies to `ProfileService` via controller. Remove once remaining modules consume services directly. |
| `content/translate-one-line.js`, `content/translator.js`, `content/ui.js`, `content/listeners-global.js`, `content/commands-bridge.js` | **Shimmed** | Delegate to the new translation services/controllers. Safe to remove once content entry points import services directly. |
| `content/translate-history.js` | **Legacy logic** | Still handles DOM walking/overlays for history translation. Candidate for migration to a dedicated controller/service pair. |
| `content/chat-watch.js`, `content/contact-onboarding.js` | **Deprecated** | Not loaded via manifest anymore. Safe to delete after confirm no external references. |
| `content/lazy-load.js` | **Keep (legacy API)** | Provides lazy loader for `translate-history.js`. Replace once history flow is refactored to use dynamic imports/controllers. |

_Last updated: `node --test` suite in place; remove rows when modules are migrated or deleted._
