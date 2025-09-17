# Legacy Module Audit

| Module | Status | Notes / Next Steps |
| --- | --- | --- |
| `content/translate-history.js` | **Legacy logic** | Still handles DOM walking/overlays for history translation. Candidate for migration to a dedicated controller/service pair. |
| `content/translate-history.js` | **Legacy logic** | Still handles DOM walking/overlays for history translation. Candidate for migration to a dedicated controller/service pair. |
| `content/lazy-load.js` | **Keep (legacy API)** | Provides lazy loader for `translate-history.js`. Replace once history flow is refactored to use dynamic imports/controllers. |

_Last updated: `node --test` suite in place; remove rows when modules are migrated or deleted._
