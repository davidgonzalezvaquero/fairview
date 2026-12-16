# Fairview — instructions for Claude Code

Before touching code, read **[AGENTS.md](AGENTS.md)** (mandatory rules) and **[docs/SLICES.md](docs/SLICES.md)** (active slice). If an instruction in this file contradicts `AGENTS.md`, `AGENTS.md` wins, and you say so.

## Doubts and questions: Confluence first

The Confluence [functional Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) is the source of truth. For any doubt or question, and before designing or proposing a decision, check Confluence first (the Definition, its comments and related pages) and compare. Only if that does not settle it, ask the user, with the facts already checked: what the source says (with a quote), what it does not say, and what you propose. If `docs/`, a plan or a wireframe contradicts it, say so; do not resolve it on your own. Subagents without Confluence access hand the question back to whoever launched them, who checks it.

## Working by slice

- Work **only on the active slice**. Do not touch later slices or invent requirements.
- If something is missing from the Definition, add a `TODO(D-xx)` with the decision id (from `docs/DECISIONS.md`) and ask. Code never links to docs: a comment states its own reason in one sentence, and `DECISIONS.md` is the one that points to the code. Do not resolve it on your own.
- When you finish, list: criteria met, criteria not met, pending decisions and how the slice is demonstrated (AGENTS.md section 8.6).

## Commands

Before calling a task done, `npm run validate` and `forge lint` must pass. Do not run `forge deploy`, `forge install` or `forge register` without explicit confirmation from the user.

## Most frequently broken rules

- **Anonymity (D-03):** no DTO, resolver, log or screen exposes the `accountId`, or any equivalent identifier, of whoever wrote a peer review. Answers always appear as `Peer A/B/C`; in Draft, the HR admin sees the assignment's names without a label (D-12), and nothing may link the two.
- **Calculations in the backend:** averages, gaps, thresholds (3/3, ≥3), completeness. The frontend only renders what it receives.
- **Permissions in resolvers**, never only in the UI.
- **Resolvers do not throw:** they return `Result<T>` and call `console.error` before returning the error.
- **UI in English**, with copy taken from the wireframes or the Definition.
- **`Review rules` kept up to date (D-11):** if you change assignment, anonymity, the thresholds of 3, evidence, states, closing or what Rovo does, check the accordion copy against the D-11 table in [docs/DECISIONS.md](docs/DECISIONS.md).
- **No new `any`.** Colors and styles come from ADS tokens, not inline styles. Exception: charts, the logo and illustrations use the brand hex values from block 10 of Propuestas de mejora, from a single palette module (see `DECISIONS.md`, "Brand colors in charts — revised").
- **Forge SQL without per-item queries:** never `Promise.all` with one query per review, person or assignment; it fails with `CONNECTION_QUEUE_LIMIT_REACHED`. Use `IN (...)` + `GROUP BY` ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#queries-per-invocation)).
- **Hexagonal dependencies:** `domain` never imports Forge, SQL, React or adapters.
- **`cssMap` in the same file:** define styles in the `.tsx` that uses them. If they are imported from another module, Compiled does not extract the rules and the app renders without margins or grids, even though `validate` passes.
- **UI is checked by looking at it:** compare in the browser against the [Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv) and, on the screens they cover, against the images of [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora), which override v1, those of [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) and its Figma, which override Propuestas de mejora except for the exceptions in `DECISIONS.md`, and those of [Improvements v3](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/22085636/Improvements+v3); `typecheck` and `build` do not catch design defects.

## Architecture

- Backend: `src/<entity>/{domain,infrastructure,resolvers}`, one use case per file in `domain/services/`. See [src/README.md](src/README.md).
- Frontend: `static/frontend/` with its own `package.json`. See `AGENTS.md` section 4.2.
- Shared types: `src/shared/types`. The frontend imports them with `@shared/types`; it does not duplicate them.

## Subagents

Defined in `.claude/agents/`. Recommended order: `architect` → implementation (`domain-impl` and `ui-impl` in parallel only once the contract is fixed) → `reviewer` and `security` on the same diff. Implementation subagents never overlap on files: if they touch the same folder, one runs after the other.

## Hooks

`.claude/settings.json` blocks or asks for confirmation on dangerous changes (the manifest's `app.id`, generated build output, `noEmit` in tsconfig, `accountId` in presentation layers, `forge deploy`) and runs eslint after every TypeScript edit.
