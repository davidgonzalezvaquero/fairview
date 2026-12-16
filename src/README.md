# Backend: one folder per business entity

The backend is no longer organized in global layers (`src/backend/...`). The first folder inside `src/` is always a **business entity**:

```text
src/
├── app/                    # resolvers.ts: the single resolver entry point for the UI
├── shared/                 # cross-cutting: types, Result, SQL migration, Teamwork Graph client, health resolver
├── identity/               # current user, roles and HR admin settings
├── review/                 # Review + Question
├── participant/            # Participant, manager and teams from Teamwork Graph
├── assignment/             # SELF/PEER assignments and collaboration signals
├── answer/                 # Answer and the 1–5 scale
├── evidence/               # Evidence and evidence validation on 1/5
├── insight/                # aggregates, 3/3 and ≥3 thresholds, summaries, closing
├── rovo/                   # evidence sources, Forge LLM gateways and Rovo actions
└── sample/                 # sample data (Settings → Add sample data, D-07)
```

## Structure inside each entity

```text
src/<entity>/
├── domain/
│   ├── entities.ts         # re-export of pure types or the entity's own types
│   ├── ports.ts            # contracts the entity needs
│   └── services/
│       └── <useCase>.ts    # ONE use case per file (assignPeers.ts, validateEvidence.ts, ...)
├── infrastructure/         # adapters: SQL, Teamwork Graph, Rovo, identity
└── resolvers/              # thin resolvers: payload -> service -> Result
```

## Rules

- `domain` does not import Forge, SQL, React or adapters.
- Each use case lives in its own file and receives its ports as parameters or through injection.
- One resolver per use case; it never computes business rules itself.
- Shared types live in `src/shared/types`. Entities re-export them so the domain has names of its own.
- SQL migrations are cross-cutting and live in `src/shared/infrastructure/sql`.

How the entities use the Teamwork Graph and Forge LLM is described in [`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md).
