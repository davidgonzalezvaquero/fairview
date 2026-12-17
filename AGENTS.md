# AGENTS.md — Fairview

> Mandatory rules for any AI agent working in this repository.
> Read them before creating, editing or deleting code. If a rule conflicts with a one-off instruction, ask before acting.

## 0. Sources of truth

| Source                                                                                                              | What for                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26)                                                        | Original idea, context and the form attachment.                                                                                |
| [Functional Definition (Definición)](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) | MVP scope, business rules, screens, acceptance criteria, data model, guide to developing with AI. **Mandatory**.               |
| [Brand image and logo (Imagen de marca y logo)](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo) | Colors, teal/amber/violet semantics, typography, logo.                                                    |
| [Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv) | Source of the English UI copy and visual reference (7 screens). Their texts are transcribed in `docs/SPECIFICATION.md` §6.0. |
| [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (improvement proposals) | Design, UX and copy changes made after the Definition, chart colors (block 10), logo and illustrations; on the screens they cover, they override the v1 wireframes. |
| [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) and its Figma | Second round of design, UX and copy (Elena Bastida). Where they apply, they override Propuestas de mejora, with the exceptions listed in `DECISIONS.md` ("Improvements v2"). |
| [Improvements v3](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/22085636/Improvements+v3) | Third round (Leo Díaz, 2026-12-14), with screenshots of the current app. Where it applies, it overrides Improvements v2; decisions in `DECISIONS.md` ("Improvements v3 and meeting"). |
| `docs/ARCHITECTURE.md` | Layers, Teamwork Graph, Forge LLM, Rovo, Forge SQL and runtime limits. |
| `docs/SPECIFICATION.md`                                                                                             | Detailed specification, contracts and task breakdown per slice.                                                                |
| `docs/SLICES.md`                                                                                                    | Agreed vertical split and build order.                                                                                         |
| `docs/DECISIONS.md`                                                                                                 | Open decisions; never resolve them by inventing.                                                                               |
| `docs/BOOTSTRAP.md`                                                                                                 | App registration, environment and first Forge commands.                                                                        |
| `src/README.md`                                                                                                     | Backend organization by business entity.                                                                                       |

**Contest submission:** 2026-12-22 12:00 PST — installation link + demo video under 5 min.

**Consultation rule:** the Confluence [functional Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) is the source of truth. For any doubt or question, and before designing or proposing a decision, check Confluence first (the Definition, its comments and related pages) and compare. Only if that does not settle it, ask the user, with the facts already checked: what the source says (with a quote), what it does not say, and what you propose. If `docs/`, a plan or a wireframe contradicts it, say so; do not resolve it on your own. Subagents without Confluence access hand the question back to whoever launched them, who checks it.

## 1. Bootstrap status

- The repository was initialized with documentation, shared types, ports per entity, base DDL and a `health` resolver. Product code has since been built slice by slice; see `docs/SLICES.md` for the current status.
- The backend lives in `src/<entity>/...` (one folder per business entity; services split by use case). The frontend is a separate project in `static/frontend/` with its own `package.json` and `src/`.
- `manifest.yml` already has the real `app.id`, written by `forge register`. Never change it by hand or copy a UUID from another app.
- Development environment ready: Node `v24.22.3` (installed with nvm; the original `v25.9.0` is not supported by the Forge CLI), npm `11.12.1`, Forge CLI installed and logged in. `npm run validate` and `forge lint` pass.
- Deployed to the DEV environment `david-dev`. After changing scopes or egress, run `forge install --upgrade`.
- **The root `tsconfig.json` must have `noEmit: false`**: Forge's `ts-loader` needs TypeScript to emit JS to bundle the handlers. `npm run typecheck` already adds `--noEmit`, so it does not generate files locally.
- The Atlassian MCP already points to `/v2/mcp`. Forge and ADS are configured in `opencode.json`.

## 2. Non-negotiable rules

1. **One vertical slice at a time.** Work only on the active slice in `docs/SLICES.md`. When you finish, list which acceptance criteria it meets.
2. **Do not invent** fields, states, screens, UI copy or rules that are not in the Definition. If something is missing, add a `TODO(D-xx)` with the decision id (from `docs/DECISIONS.md`) and ask. Code never links to docs: a comment states its own reason in one sentence, and `DECISIONS.md` is the one that points to the code.
3. **The UI is in English**, and its copy is taken from the wireframes/Definition.
4. **AI never scores.** Rovo suggests evidence and summarizes; it does not return scores or rankings, nor does it order people.
5. **Every calculation happens in the backend**: averages, gaps, anonymity thresholds (3/3, ≥3), completeness and validations. The frontend only renders what it receives.
6. **Permissions in resolvers**, never only in the interface. HR admin / manager / participant are checked in the backend.
7. **Absolute anonymity (D-03):** no evaluator —HR admin, manager, participant, Rovo or anyone else— is ever told which person wrote a peer review. No resolver, DTO, UI log, export or screen may include the `accountId` (or any equivalent identifier) of the author of a peer answer. Peer answers are always shown as `Peer A/B/C`, stable, random and generated in the backend. The assignment is not an answer (D-12): only while the review is in Draft, the HR admin sees each evaluator's name and reason, without an A/B/C label and in alphabetical order; in Open and Closed they only see the `x of N` progress. Nothing may allow that name to be linked to a label or an answer (neither `assignmentId` nor the ordering). This rule is never relaxed for any reason, not even for "calibration".
8. **Evidence only from the period** `periodFrom..periodTo`; all evidence is stored with a URL and opens in a new tab. Exception (D-08, 2026-12-01): manually pasted links that are not Jira links from the site —external and Confluence links— are accepted as `Link` without checking the period. Suggestions are always verified. Exception for sample data only (2026-12-14): since the site has no older work, a sample review may carry evidence from outside its period; real reviews do not change.
9. **Resolvers do not throw exceptions:** they return `Result<T>` and log the error with `console.error` before returning it.
10. **No console errors**, and seed data in place, before a slice is called done.

## 3. Stack

- Forge **Custom UI** (React + strict TypeScript) for every screen.
- The only UI Kit exception (D-20, 2026-12-01): the `global:ui` shell in `static/shell/`, which only renders the native menu and the `Frame` hosting the Custom UI. It has its own `package.json`; it contains no screens or business rules, and calls `getCurrentUser` directly for the menu.
- **Atlassian Design System / Atlaskit** for every component. No other UI libraries.
- **Forge SQL** for persistence. MySQL-compatible, ANSI SQL, no foreign keys.
- **Teamwork Graph** as the source of teams, collaboration signals and evidence; always read as the current user.
- **Forge LLM** (`llm` module, Claude) to pick evidence, write summaries and themes, and draft questions; its output is validated in the backend.
- **Rovo agent** (`rovo:agent`) with five actions: `suggest-evidence`, `get-person-summary`, `get-review-themes`, `get-project-signals`, `get-team-overview`.
- Jest + ts-jest for tests; ESLint flat config + Prettier.

## 4. Hexagonal architecture

### 4.1 Backend: one folder per business entity

The backend does **not** use `src/backend/...`. The first folder inside `src/` is a business entity. Inside each entity, services are split by **use case** (one file per use case), not by global layers.

```text
src/
├── app/                    # resolvers.ts: the single resolver entry point for the UI
├── shared/                 # cross-cutting: types, Result, SQL migration, Teamwork Graph client, health resolver
├── identity/               # current user, roles and HR admin settings
├── review/                 # Review + Question
├── participant/            # Participant, manager and teams from Teamwork Graph
├── assignment/             # SELF/PEER assignments and collaboration signals
├── answer/                 # Answer and the 1–5 scale
├── evidence/               # Evidence and its validation on scores 1/5
├── insight/                # aggregates, 3/3 and ≥3 thresholds, summaries, closing
├── rovo/                   # evidence sources, Forge LLM gateways and Rovo actions
└── sample/                 # sample data (Settings → Add sample data, D-07)

src/<entity>/
├── domain/
│   ├── entities.ts         # pure types of the entity (re-exported from shared/types)
│   ├── ports.ts            # contracts the entity needs
│   └── services/
│       └── <useCase>.ts    # one use case per file
├── infrastructure/         # adapters: SQL, Teamwork Graph, Rovo, identity
└── resolvers/              # one thin resolver per use case
```

**Dependency rule:** `resolvers → domain/services → domain/ports ← infrastructure`.
`domain` **never** imports Forge, SQL, React or adapters. Adapters implement ports and are injected from each resolver's composition root. Use cases are named with a verb: `assignPeers.ts`, `validateEvidence.ts`, `anonymizePeerAnswers.ts`, `aggregateReview.ts`.

Details and conventions in [`src/README.md`](src/README.md).

### 4.2 Frontend: a separate project in `static/frontend`

The frontend has its own `package.json`, `tsconfig.json`, `vite.config.ts` and `src/`. Forge serves the bundle generated in `static/frontend/build`.

```text
static/frontend/
├── index.html              # Vite entry point
├── vite.config.ts          # alias @shared -> ../../src/shared
├── build/                  # generated by `npm run build`; do not edit by hand
└── src/
    ├── app/                # composition root: providers, router, App.tsx
    ├── pages/              # route components; no business rules
    ├── features/           # one folder per slice: components/, hooks/, use-cases/
    ├── components/         # small, "dumb", reusable components driven by props
    ├── hooks/              # reusable hooks (useReviews, useReviewForm, useCurrentUser)
    ├── ports/              # backend call interfaces
    ├── adapters/           # implementation with @forge/bridge
    └── types/              # frontend view models
```

**Dependency rule:** `pages → features → hooks/components → ports`; `adapters` implement `ports` and are injected in `app`. No component imports an adapter directly.

### 4.3 Shared types

`src/shared/types` contains only DTOs/data types used by both backend and frontend. It holds no logic and no Forge/React imports. The frontend consumes them through the `@shared/types` alias configured in `static/frontend/vite.config.ts` and `static/frontend/tsconfig.json`; it **does not duplicate them**.

## 5. Backend standards

- One resolver per use case in `<entity>/resolvers/`, exported with `resolver.getDefinitions()`.
- Type it as `resolver.define<Payload, Result<Response>>(...)`; reuse the shared types.
- Services go in `<entity>/domain/services/`, one file per use case; do not group rules from several entities in the same file.
- Reduce `context` to the fields needed at the start of the resolver; never pass the raw `context` to the domain.
- Forge SQL: idempotent DDL (`CREATE TABLE IF NOT EXISTS`), a single `migrationRunner`, no `AUTO_INCREMENT`, one query per statement, no foreign keys. Add scopes with the Forge MCP, never by guesswork.
- Forge SQL: never one query per list element in parallel (`Promise.all` over `rows.map(...)`). An invocation with too many concurrent queries fails with `CONNECTION_QUEUE_LIMIT_REACHED`. Use `IN (...)` with `GROUP BY` so the number of queries does not depend on the number of elements. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#queries-per-invocation).
- Teamwork Graph: GraphQL operation names must have the form `[company]_[operation]` (company ≥ 3 characters, operation ≥ 4, total ≤ 100), e.g. `Fairview_ListTeams`. A name without an underscore makes the resolver return `Unable to list teams`.
- Resolver = 25 s maximum. If the work is long (360 assignment, summaries, closing), it goes to a `consumer`/`scheduledTrigger` (55 s–900 s).
- A `scheduledTrigger` runs without user context: if it needs an identity, use explicit impersonation and the matching scope, or move the logic to an event that has context.

## 6. Frontend standards

- Always work inside `static/frontend/`; its `package.json` is the frontend root. Do not install UI dependencies at the repository root.
- **Small, single-responsibility** components. If a component grows, extract hooks and subcomponents. Rule of thumb: ≤ ~100 lines per component.
- Use **hooks** for all state and effects; reusable logic goes in `hooks/` or in the feature's hook. No business logic in JSX.
- Presentational components receive props and callbacks; they do not call `invoke()` directly.
- ADS-first: before writing a component or token, consult the `ads` MCP (`ads_plan`, `ads_search_components`, `ads_search_tokens`). Do not guess package or token names.
- `@compiled/vite-plugin` must come **before** `@vitejs/plugin-react` in `vite.config.ts`, together with `@atlaskit/tokens/babel-plugin`; without that, the `cssMap`/`xcss` of `@atlaskit/css` run at runtime and the app renders blank. The `compiled-extracted-*.css` stylesheet must keep a relative path for Forge Custom UI.
- Import `@atlaskit/css-reset` in the frontend entry point and call `view.theme.enable()` from `@forge/bridge` before mounting React; without the reset and the theme, ADS components render without the host product's typography, margins or tokens.
- "Suggested by Rovo" uses violet; self uses amber; peers use teal, as defined on the brand page. All other colors come from ADS tokens.
- Accessibility is mandatory in interactive UI: consult `ads_get_a11y_guidelines` for buttons/forms/focus before finishing, and `ads_analyze_a11y` when reviewing components.
- No arbitrary inline styles: use ADS component props, `xcss` or `token()` from `@atlaskit/tokens`.

## 7. Minimum tests (non-negotiable)

- Peer assignment: limit of 3, fallback and a readable reason.
- Evidence required on scores 1 and 5 in peer reviews.
- Anonymity: fewer than 3 peer answers = data hidden; no peer `accountId` in the API.
- Any new business rule adds its unit test in `__tests__` next to the service.

## 8. Workflow per slice

1. Read the active slice in `docs/SLICES.md` and its criteria in the Definition.
2. Confirm the open decisions that affect the slice are resolved; if not, `TODO` + question.
3. Design the port/contract first; then the domain; then the adapter; then the UI/resolver.
4. Implement only that slice end to end (UI + resolver + SQL + permissions + tests).
5. Run `npm run validate` and `forge lint`.
6. Report: criteria met, criteria not met, pending decisions and how the slice is demonstrated.

## 9. Definition of Done

- The slice's acceptance criteria are met.
- No console errors and no new `any`.
- Tests pass, `npm run validate` is clean and `forge lint` has no errors.
- It works with the seed data and can be shown in the under-5-minute video.
- No later slices were touched and no requirements were invented.

## 10. Commands

```bash
# root: backend + tooling
npm install
npm run typecheck
npm run lint
npm test
npm run validate            # includes the frontend validate and the shell typecheck

# frontend and shell: dependencies and bundle
npm --prefix static/frontend install
npm --prefix static/shell install
npm --prefix static/frontend run dev
npm run build:frontend      # generates static/frontend/build

# Forge
forge lint
forge deploy -e david-dev   # development environment of this project
forge install --product jira -e david-dev
forge tunnel -e david-dev
```

## 11. MCP usage

- **Forge:** use `tools.forge.search-forge-docs`, `forge-app-manifest-guide`, `forge-backend-developer-guide`, `atlassian-design-tokens` and `get-api-required-scopes`. Do not memorize module keys, scopes or limits.
- **ADS:** use `tools.ads.ads_plan` for components/tokens/icons and `ads_get_a11y_guidelines` for accessibility.
- Always pass `appId: "none"` to the Forge tools until `manifest.yml` has a real `app.id`; after that, read it from the manifest.
