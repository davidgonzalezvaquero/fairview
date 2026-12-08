# Arquitectura técnica

## Principio rector

Hexagonal **en backend y en frontend**, con el backend organizado por **entidad de negocio** y los servicios divididos por **caso de uso**. El dominio no conoce a Forge, a SQL, a React ni a ADS. Los adapters sí. Las dependencias apuntan siempre hacia el dominio.

```text
UI (static/frontend/src/pages|features) ──► ports ◄── adapters (@forge/bridge)
        │
        └──► resolver (<entity>/resolvers) ──► case use (<entity>/domain/services/<useCase>)
                                                   │
                                                   └──► ports (<entity>/domain/ports) ◄── infra
```

## Backend

### Organización

El backend **no** usa `src/backend/...`. La primera carpeta dentro de `src/` es una entidad de negocio:

```text
src/
├── shared/                 # transversal: tipos, Result, migración SQL, resolver health
├── identity/               # usuario actual y roles
├── review/                 # Review + Question
├── participant/            # Participant, manager y equipo
├── assignment/             # asignaciones SELF/PEER y señales de colaboración
├── answer/                 # Answer y escala 1–5
├── evidence/               # Evidence y validación en notas 1/5
├── insight/                # agregados, umbrales 3/3 y ≥3, PersonSummary
└── rovo/                   # RovoGateway, prompts y acciones
```

Dentro de cada entidad:

```text
src/<entity>/
├── domain/
│   ├── entities.ts         # tipos puros de la entidad (re-export de `src/shared/types`)
│   ├── ports.ts            # contratos que la entidad necesita
│   └── services/
│       └── <useCase>.ts    # un caso de uso por fichero
├── infrastructure/         # adapters: SQL, Teamwork Graph, Rovo, identidad
└── resolvers/              # un resolver delgado por caso de uso
```

| Capa | Ubicación | Responsabilidad | Prohibido |
| --- | --- | --- | --- |
| Dominio | `<entity>/domain` | Tipos puros, reglas de negocio, contratos | Importar `@forge/*`, `@atlaskit/*`, React |
| Casos de uso | `<entity>/domain/services/<useCase>.ts` | Una regla/caso de uso por fichero | Mezclar entidades o hacer I/O directo |
| Infraestructura | `<entity>/infrastructure` | Implementar puertos con Forge SQL, APIs de Atlassian y Rovo | Contener reglas de negocio |
| Resolvers | `<entity>/resolvers` | Validar payload, comprobar permisos, llamar al caso de uso, devolver `Result` | Calcular medias, anonimizar, hacer SQL directo |
| Transversal | `src/shared` | DTOs, `Result`, migración SQL, resolver `health` | Reglas de una entidad concreta |

Nombres previstos de casos de uso (se crean cuando el slice esté activo): `createDraftReview.ts`, `assignPeers.ts`, `validateEvidence.ts`, `anonymizePeerAnswers.ts`, `aggregateReview.ts`, `closeReview.ts`.

### Puertos iniciales

| Puerto | Entidad | Contrato |
| --- | --- | --- |
| `ReviewRepository` | `review` | `listReviews`, `getReview`, `saveDraft` |
| `TeamworkGraphGateway` | `assignment` | `findCollaborators` con señales del periodo |
| `RovoGateway` | `rovo` | `suggestEvidence`, `summarizePerson` |
| `IdentityProvider` | `identity` | `getCurrentUser` |

### Reglas de resolver

```ts
resolver.define<Payload, Result<Response>>('name', async ({ payload, context }) => {
  // 1. reducir context a los campos necesarios
  // 2. comprobar permisos en backend
  // 3. llamar a un caso de uso del dominio
  // 4. devolver ok(value) o err(code, message); nunca lanzar
});
```

El resolver `health` es transversal y vive en `src/shared/resolvers/health.ts`.

## Forge SQL

Una base por instalación. El DDL está en `src/shared/infrastructure/sql` porque abarca todas las entidades. Tablas que mapean el modelo de datos de la Definición:

| Tabla | PK | Columnas principales |
| --- | --- | --- |
| `reviews` | `id` | `name`, `status`, `period_from`, `period_to`, `window_opens`, `window_closes`, `team_ids` (JSON), `created_by`, `launched_at`, `closed_at` |
| `questions` | `id` | `review_id`, `order_index` (modelo: `order`), `title`, `help_text`, `competency`, `scale_min`, `scale_max` |
| `participants` | `review_id`, `account_id` | `team_id`, `manager_account_id` |
| `assignments` | `id` | `review_id`, `reviewee_id`, `reviewer_id`, `type`, `peer_label`, `collaboration_score`, `reason`, `status`, `removed_at` |
| `answers` | `id` | `assignment_id`, `question_id`, `rating`, `comment`, `updated_at` |
| `evidence` | `id` | `answer_id`, `type`, `external_id`, `title`, `url`, `suggested_by_rovo` |
| `person_summaries` | `review_id`, `account_id` | `strengths`, `where_to_grow`, `context`, `generated_at` |

Restricciones confirmadas con la MCP de Forge:

- Sin **foreign keys**; los `JOIN` se hacen por índices, no por constraints.
- Una sola query por statement; SQL ANSI; evitar características específicas de TiDB.
- DDL idempotente y un único `migrationRunner`.
- Evitar `AUTO_INCREMENT`; usar UUID o `BINARY(16)`.
- Fechas como ISO-8601 `VARCHAR(40)` para simplificar comparaciones en el MVP.

Los scopes y permisos de egress se añaden con `tools.forge.get-api-required-scopes` y se validan con `forge lint`.

### Consultas por invocación

Forge SQL rechaza una invocación que abre demasiadas consultas a la vez con `ForgeSQLError CONNECTION_QUEUE_LIMIT_REACHED`. El error se vio el 2026-12-02 en `listReviews` con pocas reviews. Ni la [referencia de la API](https://developer.atlassian.com/platform/forge/storage-reference/sql-api/) ni la de [errores](https://developer.atlassian.com/platform/forge/storage-reference/sql-handling-errors/) mencionan ese código ni dan un número máximo de conexiones simultáneas. Los [límites de Forge SQL](https://developer.atlassian.com/platform/forge/limits-sql/) sí fijan, entre otros, 150 peticiones DML por segundo y 62,5 s de ejecución total por minuto.

Causa: `listReviews` construía cada resumen con `Promise.all` y cada resumen lanzaba 7 consultas en paralelo (personas y 6 recuentos de completitud). Con N reviews eran 7×N consultas simultáneas en una sola invocación. En desarrollo, React StrictMode duplica la llamada y empeora el pico.

Solución: `ReviewCountsRepository.countByReview(reviewIds)` (`src/review/infrastructure/sqlReviewCountsRepository.ts`) lee todas las reviews con **2 consultas** agrupadas, una tras otra:

- `participants`: `COUNT(*)` por `review_id`.
- `assignments` activas (`removed_at IS NULL`): `COUNT(*)` por `review_id`, `type` y `status`.

El builder (`buildSummaries`) calcula a partir de ahí los totales y el porcentaje; una review sin filas cuenta 0. El detalle de una review usa el mismo método con un solo id.

Regla para cualquier lectura nueva:

- No lances consultas SQL por cada elemento de una lista con `Promise.all`. Lee la lista con `WHERE ... IN (...)` y `GROUP BY`, y reparte el resultado en memoria.
- Mantén fijo el número de consultas de una invocación, sea cual sea el número de elementos. Si no se puede, ejecútalas en serie o por lotes pequeños.
- El `IN` se construye con un `?` por id y `bindParams(...ids)`; nunca concatenando valores.
- Un `COUNT(*)` puede volver como texto: conviértelo con `Number()`.

Pendiente de revisar con la misma regla (mismo patrón de consultas por elemento en paralelo): `src/rovo/resolvers/listVisibleReviews.ts`, `src/rovo/domain/services/selectSuggestionTarget.ts`.

Resuelto (2026-12-08, D-07 punto 14): `loadCrossPeriodContext.ts` y `getMyResults.ts` leen preguntas, participantes, asignaciones, respuestas y presencia de evidencias de todas las reviews con una consulta `IN (...)` por tabla (`listQuestionsByReviews`, `listParticipantsByReviews`, `loadReviewsData`), sin una consulta por review.

## Frontend

El frontend es un proyecto independiente con raíz en `static/frontend/`. Tiene su propio `package.json`, `tsconfig.json` y `vite.config.ts`; Forge consume `static/frontend/build`.

| Capa | Ubicación | Responsabilidad |
| --- | --- | --- |
| `app` | `static/frontend/src/app` | Composition root, providers, router, `App.tsx` |
| `pages` | `static/frontend/src/pages` | Una página por ruta; solo composición |
| `features` | `static/frontend/src/features/<slice>` | Componentes, hooks y casos de uso de un slice |
| `components` | `static/frontend/src/components` | Componentes pequeños, reutilizables, sin estado de negocio |
| `hooks` | `static/frontend/src/hooks` | Hooks genéricos (`useAsync`, `useDebouncedValue`) |
| `ports` / `adapters` | `static/frontend/src/ports`, `adapters` | Contrato de acceso al backend e implementación con `@forge/bridge` |
| `types` | `static/frontend/src/types` | View models del frontend |

Los DTOs compartidos no se duplican: se importan desde `@shared/types`, alias configurado a `../../src/shared` en Vite y TypeScript.

Normas:

- Un componente = una responsabilidad; si crece, extraer hooks y subcomponentes.
- Los componentes reciben props y callbacks; no llaman a `invoke()` directamente.
- Los hooks de feature usan puertos inyectados por `app`.
- ADS/Atlaskit para todo; tokens con `token()`; consultar la MCP ADS antes de escribir UI.
- Accesibilidad: guías ADS de botones, forms, foco y contraste antes de cerrar una pantalla.

## Rovo

`rovo:agent` con prompt de guardrails en `manifest.yml`. Las acciones (`action` modules) se añadirán en FV-6 y siempre pasarán por `RovoGateway` en `src/rovo`. El agente no tiene acceso automático a datos de otras apps: la compatibilidad de la app debe incluir los productos cuyo dato se necesite.

## Límites del runtime

| Elemento | Límite |
| --- | --- |
| Resolver / invocación de módulo UI | 25 s |
| `consumer` / `scheduledTrigger` | 55 s por defecto, hasta 900 s |
| `webtrigger`, `action`, `rovo:agent` | 55 s |
| Payload de invocación | 5 MB |
| `invoke()` frontend → backend | request 500 KB / response 5 MB |

Si una operación supera 25 s, va a un consumer async. Un resolver que lanza excepción deja la UI en loading: devolver `Result` con error.
