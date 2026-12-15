# Fairview bootstrap

## 1. Repository status

This repository contains the documentation, the shared contracts, the per-entity backend, the base DDL and the product of [`FV-0`](SLICES.md): an installable app, a Custom UI with a role-based menu, the `health`/`getCurrentUser`/`setHrGroup` resolvers and the HR configuration for jira-admins. The following slices start at [`FV-1`](SLICES.md).

`manifest.yml` already has a real `app.id`, written by `forge register`. Do not paste it by hand or copy it from another app. The app is deployed to the `david-dev` DEV environment as v3.5.0 and installed/upgraded on `one-atlas-aklz.atlassian.net` (Jira) with the `read:jira-user` scope.

## 2. Local requirements

Current state of this environment:

- Node `v24.22.3` installed with nvm (`nvm use 24`); the original `v25.9.0` is not supported by the Forge CLI.
- npm `11.12.1`.
- Forge CLI installed (also as a devDependency at the root: `npx forge ...`) and logged in.
- `forge settings set usage-analytics false` already configured (required for non-interactive mode).
- `npm install` and `npm --prefix static/frontend install` have been run; `npm run validate` and `forge lint` pass.

To work locally:

```bash
nvm use 24
npm install                              # root: backend and tooling
npm --prefix static/frontend install      # frontend: React, ADS and Vite
npx forge --version
```

If you had an old version of the CLI, do a full uninstall before reinstalling:

```bash
npm uninstall -g @forge/cli && npm install -g @forge/cli@latest
```

Alternative without a global install: use the devDependency with `npx forge ...`.

## 3. Authentication

You need an Atlassian API token with Forge permissions (line **Security → API tokens** at `id.atlassian.com`) and your Atlassian email.

```bash
forge login
forge developer-spaces list
```

## 4. App registration (already done)

```bash
forge register Fairview --developer-space-id <space-id> -y
```

`forge register` contacts Atlassian, assigns ownership to the `accountId` that runs the command and updates `manifest.yml` with a real `app.id`. All calls to the Forge MCP pass that ID in `appId` (read from the manifest).

## 5. Validation and deployment

```bash
npm run validate              # backend + frontend typecheck/build
npm --prefix static/frontend run dev   # UI only, optional
forge lint                    # manifest, scopes and egress
forge deploy -e david-dev     # DEV environment used in this project; before: npm run build:frontend
forge install --demo-site --product jira
forge tunnel                  # hot reload + logs (Chrome/Firefox)
```

If you change `permissions`, `external` or modules, or add the `sql` module, run `forge deploy` and upgrade the installation:

```bash
forge install --upgrade --product jira
```

> Adding `sql` to an already installed app triggers a major upgrade and requires administrator consent.

## 6. Accessing the app

The entry point is the Atlassian app switcher (`global:ui` module). The URL has this format:

```text
{site-hostname}/apps/{installation-id}/{app-route}
```

- `<installation-id>`: `forge install list`.
- `<app-route>`: optional (`insights`, `reviews`, `my-reviews`); the app handles it inside the `Frame`.
- Before deploying, install the shell dependencies: `npm --prefix static/shell install`.

## 7. Configured MCP servers

`opencode.json` includes:

- `atlassian` → `/v2/mcp` endpoint.
- `ads` → Atlassian Design System components, tokens and accessibility.
- `forge` → Forge documentation, manifest, scopes and SQL.

Before writing UI, consult the `ads` MCP (`ads_plan`, `ads_get_a11y_guidelines`). Before touching the manifest or scopes, consult the `forge` MCP. The full rules are in [`AGENTS.md`](../AGENTS.md).

## 8. Troubleshooting

| Symptom | Likely cause | Action |
| --- | --- | --- |
| `forge : El término 'forge' no se reconoce...` | CLI not installed or not in PATH. | Install with npm or use `npx forge`. |
| Node version error | Node 25 detected. | Install Node 24 LTS and check `node -v`. |
| `Custom UI resource must be a directory` | `resources[].path` points to a file or does not exist. | It must point to `static/frontend/build`, and `npm --prefix static/frontend run build` must have been run. |
| `found duplicate module key` | Two modules share a `key`. | Make the keys unique; they are unique across the whole manifest. |
| `forge lint` asks for scopes | Endpoint used without a declared scope. | `get-api-required-scopes` and add the minimum. |
| `TypeScript emitted no output for ...` on deploy | `noEmit: true` in the root `tsconfig.json`: Forge's `ts-loader` receives no JS to bundle the handlers. | Set `noEmit: false` at the root. `npm run typecheck` already passes `--noEmit`, so local validation still emits no files. |
| The full page is empty | The module declares `function` instead of `resource`. | Use `resource` + `resolver.function`. |
