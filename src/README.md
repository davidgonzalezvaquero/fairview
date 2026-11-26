# Backend: una carpeta por entidad de negocio

El backend ya no se organiza por capas globales (`src/backend/...`). La primera carpeta dentro de `src/` es siempre una **entidad de negocio**:

```text
src/
├── shared/                 # transversal: tipos, Result, migración SQL, resolver health
├── identity/               # usuario actual y roles
├── review/                 # Review + Question
├── participant/            # Participant, manager y equipo
├── assignment/             # asignaciones SELF/PEER y señales de colaboración
├── answer/                 # Answer y escala 1–5
├── evidence/               # Evidence y validación de evidencia en 1/5
├── insight/                # agregados, umbrales 3/3 y ≥3, PersonSummary
└── rovo/                   # RovoGateway, prompts y acciones
```

## Estructura dentro de cada entidad

```text
src/<entity>/
├── domain/
│   ├── entities.ts         # re-export de tipos puros o tipos propios de la entidad
│   ├── ports.ts            # contratos que la entidad necesita
│   └── services/
│       └── <useCase>.ts    # UN caso de uso por fichero (assignPeers.ts, validateEvidence.ts, ...)
├── infrastructure/         # adapters: SQL, Teamwork Graph, Rovo, identidad
└── resolvers/              # resolvers delgados: payload -> service -> Result
```

## Reglas

- `domain` no importa Forge, SQL, React ni adapters.
- Cada caso de uso vive en su propio fichero y recibe los puertos por parámetros o inyección.
- Un resolver por caso de uso; nunca calcula reglas de negocio dentro.
- Los tipos compartidos están en `src/shared/types`. Las entidades los re-exportan para que el dominio tenga nombres propios.
- Las migraciones SQL son transversales y viven en `src/shared/infrastructure/sql`.

Los directorios vacíos con `.gitkeep` son los puntos de entrada previstos para FV-1…FV-7. No se inventan casos de uso hasta que el slice correspondiente esté activo.
