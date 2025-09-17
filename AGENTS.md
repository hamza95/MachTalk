# AGENTS

## Project Objective
WhatsApp Web Translator adds an AI-powered contextual translator to WhatsApp Web. It leverages OpenAI Chat Completions to translate the composer text, suggest alternatives, and keep conversation context up to date.

## Architecture Summary
- Architecture diagram and full layer description live in `docs/ARCHITECTURE.md`.
- All code under `src/` follows a four-layer structure (domain → application → infrastructure → presentation) and is resolved through the runtime container (`window.WAT.resolve(...)`).
- Legacy `content/` IIFEs were eliminated; only shims (e.g. `content/content.js`) remain for logging or compatibility.

### Key Services
- `TranslationService` + `HistoryTranslationService`: orchestrate composer/history translation using the OpenAI adapter.
- `AuthService`, `ProfileService`: manage user tokens and contact profiles via storage repositories.
- `ComposerHelpers`, `LangDetector`: shared utilities registered in the container.

### Presentation Controllers
- Content: `ui/overlay-controller.js`, `ui/gear-controller.js`, `history/history-flow.js`, `listeners/global-hotkeys.js`, `commands/message-command-listener.js`, `profile/profile-controller.js`, etc.
- Popup: `auth-view-model.js`, `profile-view-model.js`, `popup-controller.js`.

## Testing
- Unit tests run with `node --test`. Execute `npm test` after changes.
- Coverage includes domain/auth/translation services, popup view models, history flow/controller, and command listener.

## Workflow
1. Coding style: strict mode, 2-space indent, semicolons, `async/await` with `try/catch`, logging with `[WAT/...]` tags.
2. Add new features using the DI container (`window.WAT.resolve`). Register services in `src/bootstrap/...`.
3. Update documentation (architecture + AGENTS) when introducing new modules.
4. Run `npm test` before submitting.
