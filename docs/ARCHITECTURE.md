# Architecture Overview

This extension follows a layered architecture that separates pure domain logic, application services, wiring/infrastructure, and presentation controllers. Dependency inversion is enforced everywhere: higher layers resolve services through the runtime container instead of importing globals.

```
┌──────────────────────────────────────────────────┐
│ Presentation (content controllers, popup VM)     │   src/interface/*
├──────────────────────────────────────────────────┤
│ Application Services (use cases, orchestration)  │   src/app/*
├──────────────────────────────────────────────────┤
│ Domain (entities, value objects, policies)       │   src/domain/*
├──────────────────────────────────────────────────┤
│ Infrastructure (adapters, storage, logging)      │   src/infra/*
└──────────────────────────────────────────────────┘
```

## Layers in Detail

### Domain (`src/domain`)
Pure functions/value objects with no external dependencies.
- `auth/`: `createApiToken`, `createUserAccount`, error helpers.
- `translation/`: translation intent builders.
- `profile/`: user/contact profile entities.

### Application (`src/app`)
Use cases operating on domain primitives, emitting domain events, consuming infrastructure ports.
- `auth/`: `auth-service`, `auth-events`.
- `translation/`: `translation-service`, `history-translation-service`.
- `profile/`: `profile-service`, `profile-events`.
- Shared: event bus utilities.

### Infrastructure (`src/infra`)
Adapters that bind browser APIs or third-party services to the application layer.
- `storage/`: wrapper around `chrome.storage` (drivers + repositories).
- `translation/`: OpenAI chat adapter.
- `auth/`: storage-backed token repository.
- `logging/`: timestamped console logger.
- `runtime/`: DI container + bootstrap registration files.
- `profile/`: repository accessing local storage.

### Presentation (`src/interface`)
Controllers/view models that bridge DOM events with application services via the container.

#### Content (`src/interface/content`)
- `helpers/composer-helper.js`: DOM helpers to locate/update the WhatsApp composer. Registered as `ComposerHelpers`.
- `ui/overlay-controller.js`: in-chat suggestion overlay.
- `ui/gear-controller.js`: floating gear button (contact editor).
- `history/history-controller.js`: exposes `HistoryTranslationService` on the legacy namespace.
- `history/history-flow.js`: main history translation loop (scan bubbles, render controls).
- `history/history-flow-controller.js`: resolves `HistoryFlow` and assigns `window.WATR_HIST`.
- `listeners/global-hotkeys.js`: hotkeys for Ctrl/Cmd+Shift+K/Y; resolves services lazily.
- `translation-controller.js`: binds translation service to legacy globals.
- `commands/message-command-listener.js`: listens to `chrome.runtime.onMessage` and invokes `TranslationService`.

#### Popup (`src/interface/popup`)
- `auth-view-model.js`: MVVM for auth screen.
- `profile-view-model.js`: MVVM for profile screen.
- `popup-controller.js`: DOM bindings to view models.
- `translation-controller.js`: ensures popup shares translation services if needed.

### Shared Utilities (`src/shared`)
- `events/event-bus.js`: simple publish/subscribe implementation.
- `lang/detector.js`: language detector service (Spanish vs English heuristics).

### Bootstrap (`src/bootstrap`)
Registers services/adapters in the container:
- `register-core.js`: logger, event bus, storage repositories, lang detector, composer helpers.
- `register-auth.js`: auth repository/service.
- `register-profile.js`: profile repository/service.
- `register-translation.js`: translation adapter/service, history translation service, history flow.
- `expose.js`: exposes the container and `WAT.resolve` on the global namespace for compatibility.

## Runtime Flow
1. `manifest.json` loads the runtime + bootstrap scripts first.
2. Each bootstrap module registers services (auth, profile, translation, history flow).
3. Presentation controllers resolve services via `WAT.resolve("ServiceName")`.
4. High-level entry points (`popup/popup.js`, `content/content.js`, `background.js`) are thin shims that call the appropriate bootstrap functions or controllers.

## Testing Strategy
- Unit tests run with `node --test` (see `tests/`). Coverage includes domain entities, application services, popup view models, command listener, and history controller.
- DOM-centric controllers should be exercised via tests that stub the container and browser APIs (see `message-command-listener.test.js`).
- Run `npm test` before shipping changes.

## Legacy Compatibility
All former `content/*.js` IIFEs have been either migrated to `src/interface` or removed. No global shims remain except the thin compatibility overlays (`translation-controller`, `history-controller`, etc.) for legacy consumers.

## Adding New Features
1. Extend domain/application first.
2. Register new services in the relevant `register-*.js` file.
3. Create controllers/view models under `src/interface/...` to bridge the DOM.
4. Update manifest to load the new controllers.
5. Add unit tests near the module (e.g., `tests/feature-name.test.js`).

