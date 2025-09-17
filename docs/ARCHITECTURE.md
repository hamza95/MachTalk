# Architecture Blueprint

## Design Goals
- **Maintainability:** isolate responsibilities so modules can evolve with minimal side-effects.
- **SOLID compliance:** favor abstractions, composition, and inversion of dependencies.
- **Testability:** expose pure services where possible, leaving DOM and Chrome APIs to thin adapters.
- **Extensibility:** make room for future providers (e.g., different LLM vendors, auth backends).
- **Incremental migration:** allow coexistence with legacy scripts until each feature is ported.

## Layered Layout
```
┌───────────────────────────┐
│ Presentation (UI Shells)  │  popup/, content/ui, listeners
├───────────────────────────┤
│ Application Services      │  src/app/* (controllers, use cases)
├───────────────────────────┤
│ Domain                    │  src/domain/* (entities, value objects, policies)
├───────────────────────────┤
│ Infrastructure Adapters   │  src/infra/* (Chrome APIs, storage, HTTP, logging)
└───────────────────────────┘
```
- **Presentation** consumes application services only through dependency injection.
- **Application Services** coordinate domain objects, emit events, and call infrastructure through ports.
- **Domain** holds pure logic: translation intents, auth credentials, throttling rules, etc.
- **Infrastructure** implements ports (storage, OpenAI client, auth gateway), registered in a container.

## Module Map
| Area | Responsibilities | Current Modules |
| --- | --- | --- |
| `src/domain/translation` | Translation intent, language normalization | `translation-intent.js` |
| `src/domain/auth` | User identity, token value object, auth errors | `user-account.js`, `api-token.js`, `errors.js` |
| `src/app/translation` | Use cases for composer/history translation | `translation-service.js`, `history-translation-service.js` |
| `src/app/auth` | Sign-in, switch user, revoke token, auth events | `auth-service.js`, `auth-events.js` |
| `src/shared/events` | Central event bus contracts | `event-bus.js` |
| `src/infra/storage` | Chrome storage adapters, schema validation | `storage-driver.js`, `storage-repository.js` |
| `src/infra/translation` | OpenAI chat adapter, future providers | `openai-adapter.js` |
| `src/infra/auth` | Auth repository over Chrome storage | `auth-repository.js` |
| `src/infra/logging` | Structured logger shared by all layers | `logger.js` |
| `src/infra/runtime` | DI container, lazy loader registry | `container.js`, `register-*.js`, `expose.js` |
| `src/interface/content` | Controllers bridging services with DOM | `profile/profile-controller.js`, `ui/overlay-controller.js`, `ui/gear-controller.js`, `history/history-controller.js`, `history/history-flow.js`, `history/history-flow-controller.js`, `listeners/global-hotkeys.js`, `translation-controller.js`, `commands/message-command-listener.js` |
| `src/interface/popup` | MVVM-like view models powering popup | `auth-view-model.js`, `profile-view-model.js`, `popup-controller.js`, `translation-controller.js` |

## Dependency Rules
1. Domain depends on nothing.
2. Application depends on domain abstractions only.
3. Infrastructure depends on application/domain (implements their ports), but never the other way around.
4. Presentation depends only on application ports and shared utilities (logger/event bus interfaces).
5. Cross-layer communication happens via interfaces (TypeScript style signatures expressed in JSDoc for now).

## Dependency Injection Strategy
- Provide a lightweight `Container` in `src/infra/runtime/container.js`.
- Register factories for each port implementation in `src/bootstrap/index.js`.
- UI entry-points (`content/content.js`, `popup/popup.js`, `background.js`) request services from the container.
- Allow lazy modules to call `resolve("TranslationService")` instead of touching globals.

## File & Naming Conventions
- All new modules use ES modules (`export`/`import`) under `src/`.
- Presentation layer still runs in MV3 without bundlers by using build step (future). For now we will expose globals via adapter entrypoints (see Migration section).
- Use prefix `create` or `build` for factory functions, `use` for use-case invokers.
- Domain classes/functions reside in singular-named files (e.g., `translation-intent.js`).

## Migration Strategy
1. **Bootstrap alongside legacy code:** `bootstrap/global-adapter.js` exposes the DI container on `window.WAT`. Existing scripts can gradually consume new services.
2. **Subsystem by subsystem:** migrate auth (popup + storage), then translation, then background messaging.
3. **Compatibility shims:** while legacy translator lives, wrap it as an infrastructure adapter implementing the new port so both UIs function.
4. **Progress tracking:** mark migrated features in this document; once complete, deprecate old IIFEs.

## Immediate Tasks
- Scaffold `src/` directory structure with placeholder modules and shared interfaces.
- Introduce `Logger`, `EventBus`, and `Container` primitives.
- Rewrite auth and translation flows on top of the new layers, keeping UI controllers thin.
- Update docs/tests as each subsystem moves over.

## Testing Guidance
- Domain and application layers should have Jest-style unit tests (to be added alongside files when tooling is ready).
- Infrastructure adapters must be stub-friendly; export factory functions to aid mocking.
- Presentation code remains integration-tested manually until we add automated harnesses.

## Open Questions
- Packaging ES modules for MV3 without bundler: likely a simple Rollup/Vite build; pending decision.
- Multi-model support: design domain objects so translation provider can swap easily.
- Offline caching strategy: to be revisited after initial migration.
