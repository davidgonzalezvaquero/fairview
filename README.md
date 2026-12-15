# Fairview — an impartial view

> Fair reviews, seen from every angle.
> _Performance reviews based on what people actually did, not on who's reviewing them._

A **Forge Custom UI** app for Jira with a **Rovo** agent that suggests evidence from the real work recorded in the **Teamwork Graph**. The AI never scores anyone: ratings are always given by people.

## Reference links

- Idea: [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26)
- Functional Definition: [Confluence — Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n)
- Brand: [Confluence — Brand image and logo](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo)
- Wireframes: [Fairview — Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv) and a local copy of the 7 PNGs in [`docs/wireframes/`](docs/wireframes/README.md)
- Specification and parallel tasks: [`docs/SPECIFICATION.md`](docs/SPECIFICATION.md)
- Work plan: [`docs/SLICES.md`](docs/SLICES.md)
- Open decisions: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Rules for agents: [`AGENTS.md`](AGENTS.md)

## Current status

The initial bootstrap is in place. It includes the documentation, shared contracts, ports per business entity, the base SQL migrations and a `health` resolver. The backend lives in `src/<entity>/...`; the frontend is a separate project in `static/frontend/` with its own `package.json`.

The app is registered (real `app.id` in `manifest.yml`) and deployed to the `david-dev` DEV environment. If scopes or egress change, run `forge install --upgrade`. The `app.id` is never invented or edited by hand.

## MVP scope

In scope: create, edit and launch reviews; automatic assignment of 3 peers from the Teamwork Graph (with the option to remove them); invitations on launch; a form with evidence suggested by Rovo; insights per review; _Pending reviews_ and _My results_.

Nice to have: insights across periods, a full answers page per person, _My results_.

Out of scope: manager review and final rating, manual HR calibration, named rankings, reminders, multiple templates, multi-language support and exports.

## Architecture

- **Hexagonal backend, one folder per entity:** `src/<entity>/domain` (entities, ports and `services/<useCase>.ts`) + `src/<entity>/infrastructure` (adapters) + `src/<entity>/resolvers`. Entities: `identity`, `review`, `participant`, `assignment`, `answer`, `evidence`, `insight`, `rovo` and `shared` (cross-cutting).
- **Independent frontend:** `static/frontend/src/pages → features → hooks/components → ports`, with adapters that use `@forge/bridge`. Its bundle is generated in `static/frontend/build`.
- **Persistence:** Forge SQL (one database per installation, MySQL-compatible, no foreign keys).
- **UI:** Custom UI with React + TypeScript + Atlassian Design System / Atlaskit. Access through `global:ui` (Preview): a native menu in UI Kit (`static/shell`) and the Custom UI app inside a `Frame`, with internal routes.
- **AI:** a `rovo:agent` with guardrailed prompts: no ratings, no rankings, no evidence outside the review period and no peer identities.

More detail in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Getting started

### 1. Requirements

- Node **24 LTS**: already installed in this environment with nvm (`nvm use 24`); the original v25.9.0 is not supported by the Forge CLI.
- Forge CLI installed (also as a devDependency: `npx forge`) and logged in.
- App registered (`app.id` in `manifest.yml`) and deployed to `david-dev`; see [`docs/BOOTSTRAP.md`](docs/BOOTSTRAP.md) for installing it on the site.

### 2. Registering the app

```bash
npm install
npm --prefix static/frontend install
forge developer-spaces list
forge register Fairview --developer-space-id <space-id> -y
```

`forge register` writes `app.id` into `manifest.yml`. See [`docs/BOOTSTRAP.md`](docs/BOOTSTRAP.md).

### 3. Development

```bash
npm run validate     # backend + frontend typecheck/build
forge lint           # validates manifest, scopes and egress
forge deploy -e development
forge install --demo-site --product jira
forge tunnel         # hot reload + logs, Chrome/Firefox only
```

To work on the UI alone: `npm --prefix static/frontend run dev`. To generate the bundle that Forge consumes: `npm run build:frontend`.

If you change `permissions`, `external` or manifest modules, run `forge deploy` and then update the installation (`forge install --upgrade`).

## Scripts

| Script                            | What it does                                                                |
| --------------------------------- | --------------------------------------------------------------------------- |
| `npm run typecheck`               | `tsc --noEmit` in strict mode.                                              |
| `npm run lint`                    | ESLint flat config for TS/TSX + React hooks.                                |
| `npm test`                        | Jest with ts-jest.                                                          |
| `npm run validate`                | Backend + `npm --prefix static/frontend run validate` (typecheck and build). |
| `npm run build:frontend`          | Generates `static/frontend/build` with Vite.                                |
| `npm run format` / `format:check` | Prettier.                                                                   |
| `npm run lint:forge`              | `forge lint` (requires a registered app).                                   |

## Slice map

Status as of 2026-12-08. The detail of each criterion is in [`docs/SLICES.md`](docs/SLICES.md) and what is still missing is in [`docs/PENDING.md`](docs/PENDING.md).

| Slice                                          | Status                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| FV-0 Installable app and skeleton per role     | Done; manager and participant menus not yet checked on the site         |
| FV-1 HR creates a review in Draft              | Done                                                                    |
| FV-2 360 assignment and launch                 | Done                                                                    |
| FV-3 Self-review                               | Done                                                                    |
| FV-4 Peer review with Rovo evidence            | Done; Bitbucket and Goals not yet checked on the site                   |
| FV-5 Closing and Insights per review           | Done; automatic closing not yet checked on the site                     |
| FV-6 Rovo: summaries, themes, heatmap and agent | Done; agent actions not yet tested as manager or participant           |
| FV-7 Demo packaging                            | In progress: seed data, install link and video still missing            |
| FV-8 / FV-9 Nice to have                       | Done; not yet tested as manager or participant                          |

## MCP note

The `atlassian`, `ads` and `forge` servers are configured in `opencode.json`. Atlassian uses the v2 endpoint. Forge and ADS are queried through Code Mode; the usage rules are in `AGENTS.md`.
