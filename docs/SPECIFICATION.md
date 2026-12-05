# Especificación técnica y desglose de tareas — Fairview

> **Estado:** `FV-0` implementado de punta a punta y desplegado/instalado en `david-dev`: app instalable, Custom UI con menú filtrado por rol, `health`, DDL idempotente y configuración HR para administradores del sitio. `FV-1` está implementado de punta a punta (lista, wizard, detalle Draft, resolvers, SQL y tests), desplegado en `david-dev` (v4.0.0) y con la instalación actualizada con los scopes de Teamwork Graph. La verificación visual final depende de datos semilla (D-07) y de registrar la consulta persistida de `reports-to` (D-04) para poblar la columna `Manager`. Quedan pendientes los slices `FV-2`…`FV-9` y verificar el menú para roles no-HR (sin datos semilla todavía, D-07).
>
> **Fuentes de verdad:** [Definición funcional](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) (alcance, reglas, pantallas, criterios, modelo de datos), [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26), [Imagen de marca y logo](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo), [Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv) y su [copia local en `docs/wireframes`](wireframes/README.md), [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) y sus imágenes en [`docs/wireframes/v2`](wireframes/v2/README.md), [`SLICES.md`](SLICES.md), [`DECISIONS.md`](DECISIONS.md) y [`ARCHITECTURE.md`](ARCHITECTURE.md).
>
> **Regla de oro:** no inventar campos, estados, pantallas, textos de UI ni reglas. Si algo falta, se escribe `TODO(D-xx)` con enlace a `DECISIONS.md` y se pregunta. La UI va en inglés y los textos se copian de la Definición/wireframes.

---

## 0. Cómo usar este documento

1. Se trabaja **un slice vertical cada vez**, el que diga `SLICES.md` como activo. El paralelismo de este documento es **dentro del slice activo**, no entre slices distintos.
2. Si se decide abrir varios slices a la vez (agentes paralelos entre slices), hace falta autorización explícita porque contradice la regla 1 de `AGENTS.md`. La sección 9 incluye el análisis de solapamiento para ese caso.
3. Cada tarea tiene un **carril** y unos **ficheros de propiedad**. Un agente no edita ficheros de otro carril; los ficheros compartidos (`src/shared/types/**`, `manifest.yml`, este documento) los edita solo el carril `C` (contratos).
4. Todas las tareas terminan con `npm run validate`. Las que tocan backend ejecutan además los tests del slice; las que tocan el manifest, `forge lint`.

---

## 1. Entregable y estado

| Pieza                                                                                                 | Estado                       |
| ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| Manifest Forge, `app.id` real, `global:ui` (D-20), `sql`, `rovo:agent`, `function`, `scheduledTrigger` | Hecho                        |
| Backend por entidad (`src/<entidad>/...`), puertos y DTOs compartidos                                 | Hecho (FV-0; resto esqueleto) |
| DDL idempotente de 8 tablas y `migrationRunner` único                                                 | Hecho                        |
| Resolver `health` con `Result<T>`                                                                     | Hecho                        |
| Frontend independiente en `static/frontend` con React + ADS + Vite                                    | Hecho (shell FV-0)           |
| Resolver `getCurrentUser` + `setHrGroup`, menú calculado en backend y scope `read:jira-user`           | Hecho                        |
| Deploy e install/upgrade en DEV `david-dev` (v3.5.0)                                                  | Hecho                        |
| Reviews, asignación, formularios, Rovo, insights, datos semilla                                       | **Pendiente**                |
| Verificación visual en Jira del menú para manager/participante                                        | **Pendiente** (D-07)         |

---

## 2. Alcance

### Dentro del MVP

- Crear, editar y lanzar reviews (RRHH).
- Asignación automática de 3 compañeros desde Teamwork Graph; RRHH puede **quitar** compañeros antes de lanzar.
- Invitaciones al lanzar: una autoevaluación + una por cada evaluación a compañero (mecanismo: D-01).
- Formulario de evaluación con evidencias sugeridas por Rovo y clicables.
- Insights por review, con notas y respuestas por persona.
- `My reviews`: pendientes y resultados (resultados completos: D-05).

### Fuera (no construir)

Evaluación del manager y nota final; validación o calibración manual de RRHH; rankings nominales; recordatorios y escalados; plantillas múltiples (solo una editable); multi-idioma (la UI es inglés); exportaciones PDF/CSV.

**Conflicto documentado:** la pantalla Open/Closed menciona «calibración de evaluadores (solo HR admin)» mientras que «calibración manual de RRHH» está fuera de alcance. **D-03 queda cerrado como anonimato absoluto**: cualquier calibración futura solo puede mostrar agregados y nunca autores de respuestas peer; su presentación concreta se decide en FV-5/FV-6.

### Nice to have (FV-8 / FV-9)

`My results` y página completa de respuestas por persona; insights entre periodos. No se empiezan hasta cerrar FV-0…FV-7.

---

## 3. Roles y permisos

La comprobación se hace **siempre en los resolvers**, nunca solo en la UI. El frontend oculta elementos, pero el backend los rechaza.

| Rol           | Determinación                                                                                     | Puede ver/hacer                                                                                                                | No puede                               |
| ------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| `HR_ADMIN`    | Grupo de Jira configurable por administradores del sitio; por defecto `administrators` (D-06 cerrado para FV-0) | Menú completo: Insights, Reviews, My reviews. Crea, edita, lanza, comparte, cierra reviews. Ve insights y respuestas de todas. | —                                      |
| `MANAGER`     | Relación `reports-to` de `AtlassianUser` en Teamwork Graph (D-04)                                 | Insights y respuestas por persona **solo de su equipo**.                                                                       | Editar reviews; ver otros equipos.     |
| `PARTICIPANT` | Cualquier usuario incluido en una review (`Participant`)                                          | Solo `My reviews`: pendientes y resultados de reviews cerradas.                                                                | Ver insights de otros; editar reviews. |

Reglas de anonimato que afectan a permisos:

- HR y manager ven respuestas de compañeros solo con etiquetas `Peer A/B/C`, nunca con `accountId`.
- Un participante **sí** ve quién es él mismo en `My reviews`, pero nunca quién escribió una evaluación de compañero sobre otra persona.
- Menos de 3 de 3 respuestas peer = datos de compañeros ocultos; agregados de equipo/proyecto solo con ≥3 personas.

---

## 4. Modelo de datos y contratos

### 4.1 Entidades (nombres y tipos exactos de la Definición)

| Entidad         | Campos                                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Review`        | `id`, `name`, `status` (`DRAFT`｜`OPEN`｜`CLOSED`), `periodFrom`, `periodTo`, `windowOpens`, `windowCloses`, `teamIds[]`, `createdBy`, `launchedAt?`, `closedAt?`                                         |
| `Question`      | `id`, `reviewId`, `order`, `title`, `helpText?`, `competency`, `scaleMin = 1`, `scaleMax = 5`                                                                                                             |
| `Participant`   | `reviewId`, `accountId`, `teamId`, `managerAccountId`                                                                                                                                                     |
| `Assignment`    | `id`, `reviewId`, `revieweeId`, `reviewerId`, `type` (`SELF`｜`PEER`), `peerLabel?` (`A`｜`B`｜`C`), `collaborationScore?`, `reason?`, `status` (`NOT_STARTED`｜`IN_PROGRESS`｜`SUBMITTED`), `removedAt?` |
| `Answer`        | `id`, `assignmentId`, `questionId`, `rating` (1–5), `comment?`, `updatedAt`                                                                                                                               |
| `Evidence`      | `id`, `answerId`, `type` (`JIRA`｜`CONFLUENCE`｜`BITBUCKET`｜`GOAL`｜`LINK`), `externalId?`, `title`, `url`, `suggestedByRovo`                                                                            |
| `PersonSummary` | `reviewId`, `accountId`, `strengths`, `whereToGrow`, `context`, `generatedAt`                                                                                                                             |

Tipos compartidos en `src/shared/types` (`domain.ts`, `api.ts`, `result.ts`). El frontend los importa con `@shared/types`; **no los duplica**. ID: UUID generado en backend; sin `AUTO_INCREMENT`.

### 4.2 Mapeo SQL

`src/shared/infrastructure/sql/schema.ts`. Una base por instalación, MySQL-compatible, sin foreign keys, una query por statement.

| Tabla              | PK                          | Notas                                                                 |
| ------------------ | --------------------------- | --------------------------------------------------------------------- |
| `reviews`          | `id`                        | `team_ids` como JSON; fechas ISO-8601 en `VARCHAR(40)`                |
| `questions`        | `id`                        | `order_index` en SQL = `order` en el modelo (ORDER es reservado)      |
| `participants`     | (`review_id`, `account_id`) | `team_id`, `manager_account_id`                                       |
| `assignments`      | `id`                        | `peer_label`, `collaboration_score`, `reason`, `status`, `removed_at` |
| `answers`          | `id`                        | `rating`, `comment`, `updated_at`                                     |
| `evidence`         | `id`                        | `suggested_by_rovo`, `url` obligatoria                                |
| `person_summaries` | (`review_id`, `account_id`) | Se generan al cerrar la review                                        |
| `app_config`       | `config_key`                | Configuración FV-0 (D-06); `hr-group` por defecto `administrators` |

### 4.3 Puertos por entidad

| Entidad                           | Puerto                                  | Operaciones                                                         |
| --------------------------------- | --------------------------------------- | ------------------------------------------------------------------- |
| `identity`                        | `IdentityProvider`                      | `getCurrentIdentity()` (Jira `/myself?expand=groups`)                |
| `identity`                        | `ParticipantRoleRepository`             | `findRoles(accountId)` desde `participants`                         |
| `identity`                        | `AppConfigStore`                        | `getHrGroup`, `setHrGroup` (D-06)                                    |
| `review`                          | `ReviewRepository`                      | `listReviews`, `getReview`, `saveDraft`                             |
| `assignment`                      | `TeamworkGraphGateway`                  | `findCollaborators(periodFrom, periodTo, revieweeId, candidateIds)` |
| `rovo`                            | `RovoGateway`                           | `suggestEvidence`, `summarizePerson` (+ temas/heatmap en FV-6)      |
| `answer` / `evidence` / `insight` | Puertos de persistencia por caso de uso | Se definen en `domain/ports.ts` cuando el slice esté activo         |

`domain` nunca importa Forge, SQL, React ni adapters. Los adapters implementan puertos y se inyectan desde el resolver.

### 4.4 Contratos de API propuestos

Nombres de resolver internos; los payloads usan **solo** campos existentes en el modelo de datos. Cualquier campo nuevo → `TODO(D-xx)`.

| Resolver           | Slice       | Payload (campos existentes)                                    | Resultado                                     | Permiso                               |
| ------------------ | ----------- | -------------------------------------------------------------- | --------------------------------------------- | ------------------------------------- |
| `health`           | FV-0        | `ping?`                                                        | `Result<HealthResponse>`                      | Público                               |
| `getCurrentUser`   | FV-0        | —                                                              | `Result<CurrentUserView>`                     | Autenticado                           |
| `setHrGroup`       | FV-0        | `group`                                                        | `Result<AppConfigResponse>`                   | Solo jira-admin (D-06)                |
| `listReviews`      | FV-1        | `status?`                                                      | `Result<readonly Review[]>`                   | HR admin; manager filtrado por equipo |
| `getReview`        | FV-1        | `id`                                                           | `Result<Review>`                              | Según estado y rol                    |
| `saveDraftReview`  | FV-1        | Review + Questions                                             | `Result<Review>`                              | HR admin                              |
| `assignPeers`      | FV-2        | `reviewId`                                                     | `Result<readonly Assignment[]>`               | HR admin                              |
| `removePeer`       | FV-2        | `assignmentId`                                                 | `Result<Assignment>`                          | HR admin, solo Draft                  |
| `launchReview`     | FV-2        | `reviewId`                                                     | `Result<Review>`                              | HR admin, solo Draft                  |
| `getMyAssignments` | FV-3        | `reviewId?`                                                    | `Result<readonly Assignment[]>`               | Participante (propias)                |
| `saveAnswer`       | FV-3 / FV-4 | `assignmentId`, `questionId`, `rating`, `comment?`, evidencias | `Result<Answer>`                              | Reviewer de la asignación             |
| `submitAssignment` | FV-3 / FV-4 | `assignmentId`                                                 | `Result<Assignment>`                          | Reviewer de la asignación             |
| `suggestEvidence`  | FV-4 / FV-6 | `reviewId`, `assignmentId`, `questionId`                       | `Result<readonly Evidence[]>`                 | Reviewer; solo periodo                |
| `closeReview`      | FV-5        | `reviewId`                                                     | `Result<Review>`                              | HR admin                              |
| `getInsights`      | FV-5        | `reviewId`, `teamId?`, `project?`                              | `Result<InsightsView>` (DTO derivado)         | HR admin / manager (equipo)           |
| `getPersonAnswers` | FV-5 / FV-8 | `reviewId`, `accountId`                                        | `Result<PersonAnswersView>` (DTO anonimizado) | HR admin / manager; D-05              |
| `summarizePerson`  | FV-6        | `reviewId`, `accountId`                                        | `Result<PersonSummary>`                       | HR admin / manager                    |

Los resolvers reducen `context` a los campos needed al inicio, no lanzan excepciones, registran con `console.error` y devuelven `ok`/`err` (`src/shared/result.ts`). Ningún DTO de respuesta incluye `accountId` de autor peer; `src/shared/anonymity.ts` tiene la guarda `assertNoPeerAuthorLeak` para futuros DTOs peer.

En Custom UI, `invoke` enruta al único resolver declarado en el módulo. `src/app/resolvers.ts` es el composition root que despacha por `functionKey` a los handlers de cada caso de uso, sin mover reglas de negocio al dispatcher.

---

## 5. Reglas de negocio

### 5.1 Fechas

| Concepto            | Campos                       | Uso                                                                         |
| ------------------- | ---------------------------- | --------------------------------------------------------------------------- |
| Period under review | `periodFrom`…`periodTo`      | Rango de las evidencias y de las señales de colaboración para asignar peers |
| Review window       | `windowOpens`…`windowCloses` | Cuándo se puede responder; en `windowCloses` la review pasa a Closed        |

Validación: `periodFrom < periodTo`, `windowOpens < windowCloses`. Toda comparación en backend.

### 5.2 Estados

```
DRAFT --Launch--> OPEN --windowCloses / Close review--> CLOSED
```

No hay vuelta atrás. Al abrir desde la lista: Draft → pestaña People (editable); Open/Closed → pestaña Insights (solo lectura).

### 5.3 Asignación de compañeros

1. Candidatos: personas de la misma review, excluyendo a la propia persona y a su manager.
2. `score = 3·workItemsCompartidos + 1·comentariosCruzados + 2·páginasCoeditadas + 2·objetivosCompartidos` en el periodo evaluado. Pesos configurables en código; estos son los iniciales.
3. Se asignan los 3 candidatos con mayor score, en orden descendente de score total de la persona evaluada.
4. Límite: un evaluador recibe como máximo **3** evaluaciones peer; si está en el límite, se toma el siguiente candidato.
5. Si no hay 3 candidatos con score > 0, se completa con personas del mismo equipo con menos carga.
6. Cada asignación guarda un motivo legible, p. ej. `"14 shared work items · 22 comments"`.
7. En Draft, RRHH puede quitar un compañero; no puede añadir manualmente en el MVP.
8. Editar una Draft recalcula la asignación **solo** si cambian el periodo o los equipos.

### 5.4 Evidencias

- Self: opcionales. Peer: **obligatoria al menos una si `rating` es 1 o 5**; sin ella no se puede pasar a la siguiente pregunta ni enviar.
- Tipos: `JIRA`, `CONFLUENCE`, `BITBUCKET`, `GOAL`, `LINK` (pegado manualmente).
- Solo elementos creados, actualizados o resueltos en `periodFrom..periodTo`.
- Toda evidencia se guarda con `url` y se abre en pestaña nueva. Con ≥1 evidencia en nota extrema: confirmación en verde.

### 5.5 Anonimato

- Etiquetas `Peer A`, `Peer B`, `Peer C` estables por persona, orden aleatorio por persona.
- Notas y comentarios peer de una persona solo si ha respondido **3 de 3**; si no, mensaje de datos ocultos (texto exacto aún no legible en [`05-person-answers.png`](wireframes/05-person-answers.png): **no inventar**).
- Agregados por equipo o proyecto solo con **≥3 personas**. El wireframe [`04-insights-open.png`](wireframes/04-insights-open.png) indica: `Aggregated data only. Groups under 3 people are hidden. No rankings.`
- El `accountId` del autor de una respuesta peer **nunca** aparece en la API ni en la UI (salvo la propia persona en `My reviews`).

### 5.6 Rovo

| Hace                                                                                                                                                                                    | No hace                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Sugerir evidencias del periodo para cada pregunta; resumir fortalezas, dónde crecer y contexto; detectar temas recurrentes; señalar posibles problemas de contexto por proyecto/cliente | Poner o sugerir notas; ordenar personas por rendimiento; mostrar evidencias fuera del periodo; revelar identidad de peers |

El prompt de guardrails ya está en `manifest.yml`. Las acciones se añaden en FV-6 y siempre pasan por `RovoGateway` con comprobación de permisos en backend. violet = IA, nunca botones ni datos de personas.

### 5.7 Completitud y KPIs (cálculo backend)

- `Completed = respuestas enviadas / respuestas esperadas` (autoevaluaciones + evaluaciones a compañeros). En Draft se muestra un guion.
- KPIs Open/Closed: completion, ratings with evidence, self vs peers gap, peer reviews submitted.
- La UI solo pinta los valores que recibe; no calcula medias, gaps ni umbrales.

---

## 6. Navegación y pantallas (textos en inglés)

### 6.0 Copia local de los wireframes

Los 7 PNG están en [`docs/wireframes/`](wireframes/README.md) con transcripción OCR al lado. Las pantallas rediseñadas en [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (Insights de una review, Insights generales, Pending reviews, logo e ilustración) están en [`docs/wireframes/v2/`](wireframes/v2/README.md) y mandan sobre v1. La tabla siguiente recoge los textos que ya se pueden leer en ellos; **el PNG manda** y el OCR puede tener errores.

| Wireframe                                                         | Textos visibles                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`02-new-review-wizard`](wireframes/02-new-review-wizard.png)     | `New performance review`, `Review name`, `Teams to review`, `Period under review`, `The work people did between these dates is what gets reviewed. Rovo only suggests evidence from this period.`, `Review window`, `When people can answer. Invitations are sent when you launch; the review closes automatically on the close date.`, `From`, `To`, `Opens`, `Closes`, `Review rules`                                                                                                                                                           |
| [`03-review-detail-draft`](wireframes/03-review-detail-draft.png) | `Launch email each person their self-review, plus one for every peer review they were assigned.`, `Reviews completed`, `Self-reviews`, `Peer reviews`, `Ratings with evidence`, `Person`, `Manager`, `Peers from Teamwork Graph`, `Showing 5 of 24 people`                                                                                                                                                                                                                                                                                        |
| [`04-insights-open`](wireframes/04-insights-open.png)             | `Aggregated data only. Groups under 3 people are hidden. No rankings.`, `All teams`, `All projects`, `Ratings by person`, `Peer rating distribution`, `Recurring themes in comments`, `Projects and clients`, `Potential context issue`, `Reviewer calibration`, `Visible to HR only`, `Average given`, `vs. other reviews`, `With evidence`                                                                                                                                                                                                      |
| [`05-person-answers`](wireframes/05-person-answers.png)           | `Review of Lucia Martin`, `You review as: Peer`, `Anonymous to Lucia`, `Back to insights`, `Self average`, `Peers average`, `Gap`, `Ratings with evidence`, chips `Self` / `Peer A` / `Peer B` / `Peer C`, `Summary by Rovo`, `Strengths`, `Where to grow`, `Context`                                                                                                                                                                                                                                                                             |
| [`06-my-reviews`](wireframes/06-my-reviews.png)                   | `Your work from Jul 1 - Dec 31, 2026 - answer by Jan 15, 2027`, `Self-review`, `About you - evidence optional`, `Peer review - anonymous`, `Not started`, `2 of 5 answered`, `Continue`, `Start`, `My results`, `Review`, `Self`, `Peers avg`, `Evidence`, `View`                                                                                                                                                                                                                                                                                 |
| [`07-peer-answer-form`](wireframes/07-peer-answer-form.png)       | `Question 1 of 5`, `Execution`, `Delivers quality work on time`, `Think about what Lucia delivered in this period: quality, deadlines and how reliable her work was for others.`, `Your rating`, `Far below`, `Far above`, `Comment`, `Suggested by Rovo from Teamwork Graph`, `Evidence for this question`, `Tick what supports your rating. Open items in a new tab to check.`, `+ Add evidence by link`, `Previous`, `Save & continue`. Confirmación verde (OCR parcial): `... needs evidence. 2 items attached — you can submit this answer.` |

### 6.1 Navegación

- `Insights` (HR admin; manager solo su equipo)
- `Reviews` (HR admin)
- Grupo `Me` → `My reviews` (todos)

Los elementos no permitidos no se muestran en la UI **y** se rechazan en el backend.

### 6.2 Reviews — lista

Tabla: `Review` (enlace), `Period`, `People`, `Completed` (barra + %, guion en Draft), `Status`. Botón primario `+ Create review`. Orden: Draft, Open, Closed; cada grupo por fecha descendente.

### 6.3 Wizard nueva review / editar

Wizard **vertical a la izquierda**: `Details`, `People`, `Questions`. Debajo, acordeón `Review rules` cerrado por defecto.

- `Details`: `Review name`; `Period under review` (From/To) con `The work people did between these dates is what gets reviewed. Rovo only suggests evidence from this period.`; `Review window` (Opens/Closes) con `When people can answer. Invitations are sent when you launch; the review closes automatically on the close date.` (`02-new-review-wizard`).
- `People`: selección de equipos (Jira Teams o grupos) con número de personas.
- `Questions`: plantilla de 5 competencias, escala 1–5; añadir, editar, reordenar, quitar.
- `Save review`: guarda como Draft, calcula asignación y lleva al detalle.

### 6.4 Detalle de review

Pestañas siempre `Insights · People · Details`. Cabecera: nombre, estado y botón `Share` (copia enlace). En Draft, además `Launch review`.

**Draft**

- Insights: estado vacío `No insights yet` + botón Launch.
- People: 4 KPIs a cero (`Reviews completed`, `Self-reviews 0/N`, `Peer reviews 0/M`, `Ratings with evidence`). Tabla `Person`, `Manager`, `Peers`; cada peer es un chip con × para quitar. Sin alertas.
- Details: resumen + `Edit details` (abre el wizard).
- `Launch review`: confirmación → Open + invitaciones (D-01). El wireframe `03-review-detail-draft` añade el texto `Launch email each person their self-review, plus one for every peer review they were assigned.`

**Open / Closed**

- Insights (por defecto): filtros de equipo y proyecto; KPIs completion, ratings with evidence, self vs peers gap, peer reviews submitted.
- `Ratings by person`: `Person`, `Self`, `Peers avg`, `Gap`, `Evidence`, botón `View answers`.
- Distribución de notas, temas recurrentes, mapa de calor por proyecto/cliente con señal de posible problema de contexto, calibración de evaluadores solo HR admin (D-03).
- People (solo lectura): `Person`, `Manager`, `Peers`, `Self-review`, `Peer reviews (x of 3)`.
- Details: solo lectura.

### 6.5 My reviews

- Una card por review Open con tareas pendientes: autoevaluación y evaluaciones peer pendientes, con estado `Not started` o `x of 5 answered`, y botón `Start` / `Continue`. **Lo ya enviado no aparece.** Cabecera del wireframe `06-my-reviews`: `Your work from Jul 1 - Dec 31, 2026 - answer by Jan 15, 2027`.
- Tabla `My results`: reviews cerradas sobre mí, columnas `Self`, `Peers avg`, `Evidence` y `View`.

### 6.6 Formulario de evaluación

- Una pregunta por pantalla + barra de progreso.
- Etiquetas de contexto: rol (`Self` / `Peer`), `Anonymous to X` en peers y fecha límite.
- Escala 1–5: `Far below`, `Below`, `Meets`, `Above`, `Far above`. Comentario opcional.
- Panel `Suggested by Rovo from Teamwork Graph` (`Evidence for this question`): elementos del periodo con checkbox, título enlazado (nueva pestaña) y opción `+ Add evidence by link`. Texto del wireframe: `Tick what supports your rating. Open items in a new tab to check.`
- Peer con nota 1 o 5 y 0 evidencias: mensaje de aviso y `Next` bloqueado. Con ≥1: confirmación en verde.
- Guardado automático; `Continue` retoma en la primera pregunta sin responder.

### 6.7 Respuestas de una persona (NICE TO HAVE, FV-8)

Ruta propia desde `View answers`. Breadcrumb, nombre, `Back to insights`, flechas anterior/siguiente. KPIs: `Self average`, `Peers average`, `Gap`, `Ratings with evidence`. Por pregunta: chips `Self`, `Peer A`, `Peer B`, `Peer C`, media de compañeros y comentarios con evidencias clicables. Columna derecha: `Summary by Rovo` (`Strengths`, `Where to grow`, `Context`). Sin 3 de 3: ocultar peers y aviso.

### 6.8 Insights generales (NICE TO HAVE, FV-9)

Comparativa entre reviews cerradas; selector `últimas 3 reviews` / `últimos 2 años` y filtro de equipo. KPIs con variación: nota media peer, % con evidencias, completion, self vs peers gap. Nota por competencia y periodo, % con evidencias, heatmap de equipos, temas al alza/estable/a la baja.

### 6.9 My results (NICE TO HAVE, FV-8)

Solo con review `CLOSED`. KPIs: self-rating, peers average, evidence items. Barras Self vs Peers por pregunta y `Summary by Rovo`. **Nunca** respuestas individuales de compañeros.

---

## 7. Diseño y tokens

La identidad se traduce a ADS; los hex son referencia de marca, **no estilos inline**. Usar componentes ADS, `xcss` y `token()`; consultar la MCP `ads` antes de escribir UI y `ads_get_a11y_guidelines` para botones/forms/foco.

| Color                           | Hex                               | Uso semántico                                 |
| ------------------------------- | --------------------------------- | --------------------------------------------- |
| Ink                             | `#172038`                         | Texto y wordmark                              |
| Teal 300 / Fair Teal / Teal 700 | `#7FD1C9` / `#109A90` / `#0B7A74` | Peers: rellenos / gráficos / texto y acciones |
| Self Amber / Amber 700          | `#F4A62A` / `#9A5A00`             | Self: gráficos / texto                        |
| Rovo Violet                     | `#6B5BD2`                         | Solo IA (sugerencias y resúmenes)             |
| Mist                            | `#F4F7F8`                         | Superficies                                   |

Reglas especiales: ámbar nunca para warnings; violeta nunca para botones ni datos de personas; estados (success/warning/error) vienen de ADS; en gráficos ámbar = self, teal = media de peers. Logo: 3 arcos teal (peers) + centro ámbar (persona), sin contacto entre ellos.

---

## 8. Estrategia de tests

### Mínimos no negociables (`AGENTS.md` §7)

| Prueba                                                        | Slice     | Descubrimiento                                                       |
| ------------------------------------------------------------- | --------- | -------------------------------------------------------------------- |
| Asignación: límite de 3, fallback y motivo legible            | FV-2      | `src/assignment/domain/services/__tests__/assignPeers.test.ts`       |
| Evidencia obligatoria en notas 1 y 5                          | FV-4      | `src/evidence/domain/services/__tests__/validateEvidence.test.ts`    |
| Anonimato: <3 respuestas peer oculto y sin `accountId` en API | FV-4/FV-5 | `src/insight/domain/services/__tests__/anonymizePeerAnswers.test.ts` |
| `Result` helpers                                              | Bootstrap | `src/shared/__tests__/result.test.ts` (hecho)                        |

Toda regla nueva añade su test unitario junto al servicio. Los servicios se prueban con puertos falsos (sin Forge). Los resolvers se comprueban por separado: permisos denegados devuelven `err`, nunca lanzan.

---

## 9. Plan de paralelización

### 9.1 Carriles

| Carril              | Responsabilidad                                              | Ficheros que posee                                                                | Puede empezar cuando                                  |
| ------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `C` Contratos       | DTOs, puertos, tipos de API, TODOs de decisiones             | `src/shared/types/**`, `<entity>/domain/ports.ts`, `static/frontend/src/types/**` | Al abrir el slice                                     |
| `D` Dominio         | Casos de uso puros, un fichero por caso de uso               | `<entity>/domain/services/**` y sus `__tests__`                                   | Tras `C`                                              |
| `I` Infraestructura | Adapters SQL / Teamwork Graph / Rovo / identidad             | `<entity>/infrastructure/**`, `src/shared/infrastructure/sql/**`                  | Tras `C`                                              |
| `R` Resolvers       | Permisos, payload → caso de uso → `Result`                   | `<entity>/resolvers/**`, `manifest.yml` si añade función                          | Tras `D` e `I`                                        |
| `U` UI              | Páginas, features, componentes, hooks, adapters frontend     | `static/frontend/src/**`                                                          | Tras `C` (trabaja contra la interfaz del puerto)      |
| `T` Tests/datos     | Tests de integración, fixtures, datos semilla, guion de demo | `__tests__`, `docs/DEMO.md`, semilla                                              | En paralelo con `D` salvo los tests que requieren `I` |

### 9.2 Olas dentro de un slice

```
Ola 1 (secuencial):  C  → congela contratos del slice
Ola 2 (PARALELO):    D  |  I  |  U  |  T(fixtures)
Ola 3 (PARALELO):    R  |  T(tests que necesitan adapters)
Ola 4 (secuencial):  integración + npm run validate + forge lint + reporte
```

### 9.3 Reglas para evitar colisiones

- Un solo agente escribe `src/shared/types/**` y `manifest.yml` por ola. Si otra tarea necesita un cambio ahí, lo pide al carril `C`.
- Cada caso de uso es un fichero distinto: dos agentes pueden trabajar en `assignPeers.ts` y `validateEvidence.ts` simultáneamente sin solapamiento.
- Los componentes ADS se crean en `static/frontend/src/components/` y las features en `static/frontend/src/features/<slice>/`; nadie edita `App.tsx` salvo el carril `U` del slice que añade la ruta.
- Si una decisión `D-xx` está abierta, el carril `D` puede implementar la lógica **inyectando el valor pendiente por parámetro** y dejando `TODO(D-xx)`; el carril `R` no puede cablear la fuente real hasta que se cierre.

### 9.4 Si se paralelizan varios slices (requiere autorización)

| Slice       | Solapa con                                       | Riesgo                               |
| ----------- | ------------------------------------------------ | ------------------------------------ |
| FV-1 / FV-2 | `review` (ReviewRepository, resolvers de Review) | Alto: misma entidad y mismo wizard   |
| FV-3 / FV-4 | `answer`, `evidence`, formulario                 | Alto: mismo componente de formulario |
| FV-5 / FV-6 | `insight`, `rovo`, pantalla de Insights          | Medio: mismo DTO de insights         |
| FV-7        | Tomado de todos                                  | Solo puede empezar al final          |
| FV-8 / FV-9 | `insight`, página de insights                    | Bajo entre sí, alto con FV-5         |

Conclusión: el paralelismo seguro es **intraslice**; el interestlice solo para tareas de documentación/semilla que no toquen código de producto.

---

## 10. Desglose de tareas por slice

Leyenda: `C` contratos · `D` dominio · `I` infraestructura · `R` resolvers · `U` UI · `T` tests/datos. Las tareas de la misma ola se ejecutan en paralelo.

### FV-0 — App instalable y esqueleto por rol

**Objetivo:** menú por rol, `health`, DDL, full page sin errores. **Decisiones aplicadas:** D-03 (anonimato absoluto) y D-06 (grupo HR configurable solo por jira-admin). La presentación de la calibración sigue pendiente para FV-5/FV-6 y el origen de equipos para FV-1.

| ID     | Carril | Tarea                                                                                                    | Ficheros / salida                                                      | Estado |
| ------ | ------ | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------ |
| FV0-01 | C      | Definir `CurrentUserView`, `MenuKey`, `JiraIdentity`, DTOs de config y guarda D-03                         | `src/shared/types/**`, `src/shared/anonymity.ts`, `src/identity/domain/ports.ts` | Hecho  |
| FV0-02 | D      | Casos de uso `resolveMenuForUser`, `resolveCurrentUser` e `isSiteAdmin`                                   | `src/identity/domain/services/**`                                      | Hecho  |
| FV0-03 | I      | Adapter de identidad desde Jira `/myself?expand=groups`; repos SQL de roles y de `app_config`              | `src/identity/infrastructure/**`                                       | Hecho  |
| FV0-04 | R      | Resolvers `getCurrentUser`/`setHrGroup` con `Result`, permisos y composition root del módulo               | `src/identity/resolvers/**`, `src/app/resolvers.ts`                    | Hecho  |
| FV0-05 | U      | Shell con navegación `Insights`, `Reviews`, `Me > My reviews` filtrada por el menú devuelto por backend   | `static/frontend/src/app/**`, `components/`, `features/identity/**`    | Hecho  |
| FV0-06 | T      | Tests de menú por rol, configuración HR, admin check, anonimato y `health`                                | `__tests__` junto a servicios                                          | Hecho (18 tests) |
| FV0-07 | T      | Verificar full page en `david-dev`: consola limpia, DDL creado y datos para roles no-HR                   | `docs/DEMO.md`                                                         | Parcial: deploy/install hechos; verificación visual pendiente (D-07) |

**Menú derivado en backend:** HR admin → `Insights`, `Reviews`, `My reviews`; manager → `Insights`, `My reviews`; participante → `My reviews`. El frontend no calcula roles ni permisos.

**Criterios:** `forge lint` limpio; `npm run validate` limpio; `health` devuelve `Result` sin lanzar; 8 tablas con DDL idempotente y un único `migrationRunner` (los resolvers FV-0 lo ejecutan de forma memoizada para que la primera invocación no dependa del trigger horario); app desplegada e instalada con scope `read:jira-user`. **Pendiente:** comprobar en navegador que no hay errores de consola y que el menú oculto funciona para manager/participante cuando existan datos semilla (D-07).

---

### FV-1 — HR crea una review en Draft

**Objetivo:** lista + wizard (Details/People/Questions) + detalle Draft. **Decisiones aplicadas:** D-04 (manager desde Teamwork Graph) y D-06 (equipos = Jira Teams de Teamwork Graph).

| ID     | Carril | Tarea                                                                                                         | Ficheros / salida                                                  | Ola | Depende        |
| ------ | ------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --- | -------------- |
| FV1-01 | C      | DTOs `ListReviewsQuery`, `CreateReviewInput`, `ReviewView`; validar que no aparecen campos nuevos             | `src/shared/types/**`, `src/review/domain/ports.ts`                | 1   | —              |
| FV1-02 | D      | `validateReviewInput.ts`: `periodFrom < periodTo`, `windowOpens < windowCloses`, ≥1 equipo, ≥1 pregunta       | `src/review/domain/services/validateReviewInput.ts` + test         | 2   | FV1-01         |
| FV1-03 | D      | `saveDraftReview.ts`: UUID, plantilla de 5 competencias, escala 1–5, recálculo solo si cambia periodo/equipos | `src/review/domain/services/saveDraftReview.ts` + test             | 2   | FV1-01         |
| FV1-04 | I      | `SqlReviewRepository`: `listReviews`, `getReview`, `saveDraft` + Questions                                    | `src/review/infrastructure/**`                                     | 2   | FV1-01         |
| FV1-05 | R      | Resolvers `listReviews`, `getReview`, `saveDraftReview` con permisos HR admin                                 | `src/review/resolvers/**`                                          | 3   | FV1-02…04      |
| FV1-06 | U      | Página `Reviews` + tabla con orden Draft/Open/Closed y `Completed`                                            | `static/frontend/src/pages/ReviewsPage.tsx`, `features/reviews/**` | 2   | FV1-01         |
| FV1-07 | U      | Wizard vertical con 3 pasos y acordeón `Review rules`; navegación entre pasos visitados                       | `static/frontend/src/features/reviewWizard/**`                     | 2   | FV1-01         |
| FV1-08 | U      | Detalle Draft: pestañas, 4 KPIs a cero, tabla Person/Manager/Peers con chips ×                                | `static/frontend/src/features/reviewDetail/**`                     | 2   | FV1-01         |
| FV1-09 | T      | Tests de validación, orden de lista y recálculo condicional                                                   | `__tests__`                                                        | 2   | FV1-02, FV1-03 |
| FV1-10 | T      | D-04 y D-06 cerradas: manager vía `reports-to`, equipos vía Jira Teams; sin TODO pendiente                    | `docs/DECISIONS.md`, reporte                                       | 4   | —              |

**Criterios:** ver `SLICES.md` FV-1. D-04 y D-06 resueltas; People y recálculo usan Jira Teams y relación `reports-to`.

---

### FV-2 — Asignación 360 y lanzamiento

**Objetivo:** calcular peers desde Teamwork Graph, explicar motivo, lanzar. **Bloqueado por:** D-01.

| ID     | Carril | Tarea                                                                                                    | Ficheros / salida                                             | Ola | Depende        |
| ------ | ------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --- | -------------- |
| FV2-01 | C      | `CollaborationSignal`, `FindCollaboratorsInput`, DTO de `Assignment` con `reason`                        | `src/assignment/domain/entities.ts`, `ports.ts`               | 1   | FV1-01         |
| FV2-02 | D      | `scoreCollaboration.ts`: fórmula exacta con pesos constantes                                             | `src/assignment/domain/services/scoreCollaboration.ts` + test | 2   | FV2-01         |
| FV2-03 | D      | `assignPeers.ts`: excluir propio/manager, top 3, límite 3 por evaluador, fallback equipo, motivo legible | `src/assignment/domain/services/assignPeers.ts` + test        | 2   | FV2-01, FV2-02 |
| FV2-04 | I      | `TeamworkGraphCollaboratorsGateway`: señales dentro de `periodFrom..periodTo`                            | `src/assignment/infrastructure/**`                            | 2   | FV2-01         |
| FV2-05 | I      | Persistencia de Assignment + `removePeer`                                                                | `src/assignment/infrastructure/**`                            | 2   | FV2-01         |
| FV2-06 | R      | Resolvers `assignPeers`, `removePeer`, `launchReview` (solo Draft, HR admin); TODO(D-01) invitaciones    | `src/assignment/resolvers/**`                                 | 3   | FV2-03…05      |
| FV2-07 | U      | Chips de peers con × en People; confirmación de `Launch review`                                          | `static/frontend/src/features/reviewDetail/**`                | 2   | FV2-01         |
| FV2-08 | T      | Tests obligatorios: límite 3, fallback, motivo; test de invitaciones pendiente de D-01                   | `src/assignment/domain/services/__tests__/**`                 | 2   | FV2-03         |

**Criterios:** fórmula, límite, fallback, motivo y tests; invitaciones **bloqueadas** por D-01.

---

### FV-3 — Autoevaluación del participante

**Objetivo:** formulario self de una pregunta por pantalla, guardado automático. **Bloqueado por:** D-08 (prompts).

| ID     | Carril | Tarea                                                                                                      | Ficheros / salida                                                      | Ola | Depende        |
| ------ | ------ | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --- | -------------- |
| FV3-01 | C      | Puertos `AnswerRepository`, view model del formulario (rol, deadline, progreso)                            | `src/answer/domain/ports.ts`, `static/frontend/src/types/**`           | 1   | —              |
| FV3-02 | D      | `saveAnswer.ts` y `submitAssignment.ts`: escala 1–5, comentario opcional, `updatedAt`                      | `src/answer/domain/services/**` + tests                                | 2   | FV3-01         |
| FV3-03 | D      | `resumeAtFirstUnanswered.ts`: índice de la primera pregunta sin responder                                  | `src/answer/domain/services/**` + test                                 | 2   | FV3-01         |
| FV3-04 | I      | `SqlAnswerRepository`                                                                                      | `src/answer/infrastructure/**`                                         | 2   | FV3-01         |
| FV3-05 | R      | Resolvers `getMyAssignments`, `saveAnswer`, `submitAssignment`; permiso reviewer                           | `src/answer/resolvers/**`, `src/assignment/resolvers/**`               | 3   | FV3-02…04      |
| FV3-06 | U      | `My reviews`: cards con `Start`/`Continue`, estado `Not started` / `x of 5 answered`, ocultar enviadas     | `static/frontend/src/pages/MyReviewsPage.tsx`, `features/myReviews/**` | 2   | FV3-01         |
| FV3-07 | U      | Formulario: barra de progreso, etiquetas `Self`, fecha límite, escala `Far below…Far above`, guardado auto | `static/frontend/src/features/answerForm/**`                           | 2   | FV3-01         |
| FV3-08 | T      | Tests de guardado/reanudación y de que evidencias self son opcionales                                      | `__tests__`                                                            | 2   | FV3-02, FV3-03 |

---

### FV-4 — Evaluación de compañero con evidencia Rovo y anonimato

**Objetivo:** evidencias obligatorias en 1/5, panel Rovo, anonimato real. **Bloqueado por:** D-05, D-08.

| ID     | Carril | Tarea                                                                                                                            | Ficheros / salida                                                                 | Ola | Depende        |
| ------ | ------ | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --- | -------------- |
| FV4-01 | C      | `SuggestEvidenceInput`, `Evidence`, view model anonimizado (`Peer A/B/C`, sin `accountId`)                                       | `src/evidence/domain/ports.ts`, `src/shared/types/**`, `src/rovo/domain/ports.ts` | 1   | —              |
| FV4-02 | D      | `validateEvidence.ts`: rating 1 o 5 requiere ≥1 evidencia; tipos permitidos; URL obligatoria                                     | `src/evidence/domain/services/validateEvidence.ts` + test                         | 2   | FV4-01         |
| FV4-03 | D      | `filterEvidenceByPeriod.ts`: creado/actualizado/resuelto en `periodFrom..periodTo`                                               | `src/evidence/domain/services/filterEvidenceByPeriod.ts` + test                   | 2   | FV4-01         |
| FV4-04 | D      | `anonymizePeerAnswers.ts`: etiquetas estables, orden aleatorio, sin `accountId`, ocultar si <3 de 3                              | `src/insight/domain/services/anonymizePeerAnswers.ts` + test                      | 2   | FV4-01         |
| FV4-05 | I      | `RovoEvidenceGateway` (usa `RovoGateway`); TODO(D-08) para prompts/acciones                                                      | `src/rovo/infrastructure/**`                                                      | 2   | FV4-01         |
| FV4-06 | I      | Persistencia de Evidence                                                                                                         | `src/evidence/infrastructure/**`                                                  | 2   | FV4-01         |
| FV4-07 | R      | Resolvers `suggestEvidence` y `saveAnswer` con validación Peers + filtro de periodo                                              | `src/evidence/resolvers/**`, `src/answer/resolvers/**`                            | 3   | FV4-02…06      |
| FV4-08 | U      | Formulario Peer: etiqueta `Anonymous to X`, panel `Suggested by Rovo`, checkbox, enlaces nueva pestaña, `+ Add evidence by link` | `static/frontend/src/features/answerForm/**`                                      | 2   | FV4-01         |
| FV4-09 | U      | Bloqueo de `Next` en 1/5 sin evidencias; confirmación verde con ≥1                                                               | `static/frontend/src/features/answerForm/**`                                      | 2   | FV4-01         |
| FV4-10 | T      | Tests obligatorios: evidencia 1/5, anonimato <3, auditoría de `accountId` en respuestas                                          | `__tests__`                                                                       | 2   | FV4-02, FV4-04 |

**Criterios:** todos salvo los textos exactos del aviso de datos ocultos y el alcance de `View answers` (D-05/D-08).

---

### FV-5 — Cierre e Insights por review

**Objetivo:** cierre, KPIs, tabla de notas, temas, heatmap, calibración HR. **Bloqueado por:** D-02, D-03, D-05.

| ID     | Carril | Tarea                                                                                                                    | Ficheros / salida                                                | Ola | Depende        |
| ------ | ------ | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | --- | -------------- |
| FV5-01 | C      | DTOs de Insights (KPIs, filas `Ratings by person`, temas, heatmap, calibración); sin `accountId` de peers                | `src/insight/domain/entities.ts`, `static/frontend/src/types/**` | 1   | —              |
| FV5-02 | D      | `aggregateReview.ts`: completion, ratings with evidence, gap, peer reviews submitted; umbral ≥3 personas                 | `src/insight/domain/services/aggregateReview.ts` + test          | 2   | FV5-01         |
| FV5-03 | D      | `closeReview.ts`: transición Open→Closed y generación de `PersonSummary`; TODO(D-02) cierre automático                   | `src/insight/domain/services/closeReview.ts` + test              | 2   | FV5-01         |
| FV5-04 | D      | `buildThemesAndHeatmap.ts` a partir de comentarios y proyecto/cliente; señal de posible problema                         | `src/insight/domain/services/**` + test                          | 2   | FV5-01         |
| FV5-05 | I      | Persistencia de `PersonSummary` y consultas agregadas                                                                    | `src/insight/infrastructure/**`                                  | 2   | FV5-01         |
| FV5-06 | R      | Resolvers `closeReview`, `getInsights`, `summarizePerson`, `getPersonAnswers` (D-05)                                     | `src/insight/resolvers/**`, `src/rovo/resolvers/**`              | 3   | FV5-02…05      |
| FV5-07 | I/R    | Cierre automático en `windowCloses`: implementar la opción elegida en D-02 (scheduledTrigger o evento con impersonación) | `manifest.yml`, `src/shared/infrastructure/**`                   | 3   | FV5-03 + D-02  |
| FV5-08 | U      | Detalle Open/Closed: filtros, 4 KPIs, `Ratings by person`, `View answers`, distribución, temas, heatmap                  | `static/frontend/src/features/insights/**`                       | 2   | FV5-01         |
| FV5-09 | U      | People y Details en solo lectura; botón `Close review` solo HR admin                                                     | `static/frontend/src/features/reviewDetail/**`                   | 2   | FV5-01         |
| FV5-10 | T      | Tests de umbrales (3/3 y ≥3), KPIs y anonimato en agregados                                                              | `__tests__`                                                      | 2   | FV5-02, FV5-03 |

---

### FV-6 — Rovo: sugerencias, resúmenes, temas, heatmap y agente

**Objetivo:** adaptador real de Rovo y acciones con guardrails. **Bloqueado por:** D-03, D-08.

| ID     | Carril | Tarea                                                                                                                  | Ficheros / salida                                        | Ola | Depende        |
| ------ | ------ | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --- | -------------- |
| FV6-01 | C      | Contratos de acciones Rovo y DTOs de temas/heatmap; ningún DTO de nota/ranking                                         | `src/rovo/domain/ports.ts`, `src/shared/types/**`        | 1   | —              |
| FV6-02 | D      | `guardrailRovoOutput.ts`: rechazar notas, rankings, orden de personas, evidencia fuera de periodo e identidad de peers | `src/rovo/domain/services/guardrailRovoOutput.ts` + test | 2   | FV6-01         |
| FV6-03 | I      | `RovoGateway` real: `suggestEvidence`, `summarizePerson` + temas/contexto                                              | `src/rovo/infrastructure/**`                             | 2   | FV6-01         |
| FV6-04 | R      | Acciones `rovo:agent` / `action` pasando por `RovoGateway` y permisos backend; TODO(D-08) prompts definitivos          | `manifest.yml`, `src/rovo/resolvers/**`                  | 3   | FV6-02, FV6-03 |
| FV6-05 | U      | Panel `Summary by Rovo` con violeta; sin botones violeta                                                               | `static/frontend/src/features/insights/**`               | 2   | FV6-01         |
| FV6-06 | T      | Test de guardrails (IA nunca puntúa) y de que el agente ve los productos necesarios                                    | `__tests__` + reporte                                    | 2   | FV6-02         |

---

### FV-7 — Packaging de demo

**Objetivo:** datos semilla, enlace, vídeo <5 min. **Bloqueado por:** D-07.

| ID     | Carril | Tarea                                                                          | Ficheros / salida              | Ola | Depende |
| ------ | ------ | ------------------------------------------------------------------------------ | ------------------------------ | --- | ------- |
| FV7-01 | T      | Definir usuarios, equipos, work items, páginas, PRs, objetivos y fechas (D-07) | `docs/DEMO.md`, script semilla | 1   | D-07    |
| FV7-02 | T      | Crear datos semilla en Jira/Confluence/Bitbucket/Goals                         | Entorno demo                   | 2   | FV7-01  |
| FV7-03 | T      | Recorrido de demo sin errores en consola; capturas y guion                     | `docs/DEMO.md`                 | 3   | FV0…FV6 |
| FV7-04 | T      | Enlace de instalación + vídeo <5 min antes del 2026-12-22 12:00 PST            | Entregable                     | 4   | FV7-03  |

---

### FV-8 — My results y respuestas de persona (nice to have)

**Objetivo:** resultados propios y página completa de respuestas. **Bloqueado por:** D-05.

| ID     | Carril | Tarea                                                                                              | Ficheros / salida                                 | Ola | Depende |
| ------ | ------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------- | --- | ------- |
| FV8-01 | C      | DTOs `MyResultsView`, `PersonAnswersView` (solo medias en My results)                              | `src/shared/types/**`                             | 1   | D-05    |
| FV8-02 | D      | `buildMyResults.ts` y `buildPersonAnswers.ts` con anonimato y umbral 3/3                           | `src/insight/domain/services/**` + tests          | 2   | FV8-01  |
| FV8-03 | R      | Resolvers `getMyResults`, `getPersonAnswers`                                                       | `src/insight/resolvers/**`                        | 3   | FV8-02  |
| FV8-04 | U      | Página `My results` (solo Closed) con KPIs y barras Self vs Peers                                  | `static/frontend/src/pages/MyResultsPage.tsx`     | 2   | FV8-01  |
| FV8-05 | U      | Página de respuestas: breadcrumb, `Back to insights`, flechas, chips Peer A/B/C, `Summary by Rovo` | `static/frontend/src/pages/PersonAnswersPage.tsx` | 2   | FV8-01  |

---

### FV-9 — Insights entre periodos (nice to have)

**Objetivo:** comparativa entre reviews cerradas.

| ID     | Carril | Tarea                                                                                                   | Ficheros / salida                                       | Ola | Depende |
| ------ | ------ | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --- | ------- |
| FV9-01 | C      | DTO de comparativa (rango, equipo, variaciones)                                                         | `src/shared/types/**`                                   | 1   | FV5-01  |
| FV9-02 | D      | `aggregateAcrossReviews.ts`: medias, % con evidencias, completion, gap, temas al alza/estable/a la baja | `src/insight/domain/services/**` + tests                | 2   | FV9-01  |
| FV9-03 | R      | Resolver `getCrossPeriodInsights`                                                                       | `src/insight/resolvers/**`                              | 3   | FV9-02  |
| FV9-04 | U      | Página Insights generales con selector de rango y heatmap de equipos                                    | `static/frontend/src/pages/CrossPeriodInsightsPage.tsx` | 2   | FV9-01  |

---

## 11. Verificación y reporte

Comandos que se ejecutan al cerrar **cada** slice:

```bash
npm run validate                       # typecheck + lint + tests + typecheck/build del frontend
forge lint                             # manifest, scopes y egress
forge deploy -e david-dev              # si cambió backend/manifest
forge install --upgrade --product jira # si cambiaron scopes o egress
```

Reporte obligatorio del slice:

1. Criterios de aceptación cumplidos / no cumplidos (uno por uno, con enlace a este documento).
2. Decisiones pendientes: `D-xx, ...` o `ninguna`.
3. Cómo se demuestra en la demo (<5 min).
4. `npm run validate` y `forge lint`: resultado.

---

## 12. Decisiones abiertas

| ID   | Decisión                                                                                    | Bloquea          |
| ---- | ------------------------------------------------------------------------------------------- | ---------------- |
| D-01 | Mecanismo y texto de las invitaciones al lanzar                                             | FV-2             |
| D-02 | Cierre automático: scheduledTrigger vs evento con impersonación                             | FV-5             |
| D-03 | Regla cerrada: anonimato absoluto; presentación de calibración pendiente                    | FV-5, FV-6       |
| D-04 | Origen de `managerAccountId`                                                                | FV-1, FV-2       |
| D-05 | Alcance de `View answers` en el MVP                                                         | FV-4, FV-5, FV-8 |
| D-06 | Parcial: grupo HR configurable por jira-admin; origen de equipos pendiente                  | FV-1             |
| D-07 | Datos semilla concretos                                                                     | FV-7             |
| D-08 | Prompts/acciones Rovo y compatibilidad multi-producto                                       | FV-3, FV-4, FV-6 |

El comentario abierto de la Definición pide a Elena Bastida y Leo Díaz validar el alcance: es una invitación a confirmar, no una decisión cerrada.
