# Plan: Fairview MVP (FV-2 → FV-7) con subagentes en paralelo

**Fuentes:** [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26) · [Definición](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) · `AGENTS.md` · `docs/SLICES.md` · `docs/SPECIFICATION.md` §10 · `docs/DECISIONS.md`
**Entrega:** 2026-12-22 12:00 PST (enlace de instalación + vídeo < 5 min)
**Complejidad:** Large
**Paralelismo entre slices:** autorizado por el usuario (2026-11-28) en las parejas de este plan.

## 0. Cómo ejecutar este plan (leer primero, gastar poco)

1. **Una sesión limpia por ola.** Al empezar: leer solo §0, §1 (estado) y la ola que toca. No releer el repo; lo necesario está aquí o en `.claude/plans/contracts/`. La Definición de Confluence sí se consulta ante cualquier duda y antes de diseñar o proponer decisiones (AGENTS.md §0).
2. **Orquestador (sesión principal):** lanza en un solo mensaje todas las tareas de la ola marcadas `∥`, espera, integra, ejecuta la verificación de la ola y actualiza la tabla de §1. Nada más.
3. **Prompt de cada subagente (plantilla corta):**
   > Ejecuta la tarea `<ID>` de `.claude/plans/fairview-mvp.plan.md`. Lee solo la tarjeta de la tarea, el contrato `.claude/plans/contracts/<bloque>.md` y los ficheros listados en «Lee». Busca código con `codebase-memory-mcp` (`search_graph`, `get_code_snippet`) en lugar de leer ficheros enteros. Solo escribe en «Posee». Valida con el comando de la tarjeta. Responde en ≤ 15 líneas: ficheros tocados, criterios cubiertos, TODO/decisiones.
4. **Modelos:** `domain-impl` y `ui-impl` → `sonnet` (ya en su frontmatter). `architect`, `reviewer`, `security` → `sonnet` también salvo que una ola marque `opus`. Spikes de documentación → `general-purpose` con `model: sonnet`.
5. **Colisiones:** dueño único por ola de `src/shared/types/**`, `src/app/resolvers.ts`, `manifest.yml`, `static/frontend/src/app/**`. Mismo árbol de trabajo (sin worktrees). En olas paralelas cada agente valida solo lo suyo: `npx jest <ruta>` y `npx eslint <ficheros>`; el `npm run validate` completo lo hace el orquestador al cerrar la ola.
6. **Nunca sin confirmación del usuario:** `git commit/push`, `forge deploy`, `forge install`, escrituras en el site de Atlassian (datos semilla).

## 1. Estado

| Ola | Contenido | Estado |
|---|---|---|
| W0 | Preflight + spikes D-10 y D-08 | done |
| W1 | Contratos FV-2 + FV-3 | done |
| W2 | Implementación FV-2 ∥ FV-3 | done (validate OK, sin probar en el site) |
| W3 | Resolvers + cableado UI FV-2/FV-3 | done (validate OK, forge lint sin errores; sin probar en el site) |
| W4 | Cierre bloque 1 (validate, review, security, navegador) | done (2026-11-29: probado también desplegado sin tunnel; D-12 aplicada, sin commit) |
| W5 | Contratos FV-4 + FV-6a (+ spike S3) | done (2026-11-29: `contracts/block2.md`; validate OK; TWG probado en david-dev; antes de W6 instalar las dependencias de `block2.md`) |
| W6 | Implementación FV-4 ∥ FV-6a | done (2026-11-29: frontend y lint OK; 3 errores de `typecheck` y 2 tests fallan solo en `answer/resolvers`, W7; A-TWG sin migrar, ver D-10; sin probar en el site) |
| W7 | Resolvers + cableado FV-4/FV-6a | done (2026-11-29: validate OK, forge lint sin errores; subida major por el scope `read:page:confluence`, requiere `forge install --upgrade`; panel visto solo con bridge falso; sin probar en el site, sin commit) |
| W8 | Cierre bloque 2 | done (2026-11-29: probado desplegado en david-dev, panel, enlaces y acción Rovo OK; `security` sin bloqueantes; `reviewer` NO APROBADO: (1) más de 5 enlaces nuevos en un guardado los borra todos, `resolveAnswerEvidence.ts:67` + `sendAnswer.ts:38-48`; (2) un enlace rechazado elimina también los válidos; (3) URL canónica distinta de la del borrador, `resolveAnswerEvidence.ts:66-73`, no reproducido en el site. Falta: prompt del agente (inventa ids), `Submit`, Self. Fallos 1-3 y prompt corregidos después (validate OK, 294 tests; sin commit). Desplegado y probado: 7 enlaces nuevos por tandas, `Submit` y agente OK; `reviewer` APROBADO. Sin probar: Self, Bitbucket, Goals, rechazo/renombrado en el site; el agente aún falla un primer intento con id inventado) |
| W9 | Contratos FV-5 + FV-6b | done (2026-11-30: `contracts/block3.md`; validate OK, 306 tests; contrastado con la Definición. D-13 a D-17 cerradas por el usuario; heatmap: recortar si el 15-dic no funciona) |
| W10 | Implementación FV-5 ∥ FV-6b | done (2026-11-30: I-D, I-I, I-U, S-D, S-I, P0 y lectores como app; validate OK; `forge lint` sin errores; W10 sin desplegar ni probar en el site. Aparte, commit `80a1345`: nombres por REST de Jira y reintentos de Teamwork Graph, probado en `david-dev`) |
| W11 | Resolvers + cableado FV-5/FV-6b | done (2026-11-30: R3 y U3; validate OK; `forge lint` sin errores, avisa de versión major; UI vista solo con bridge falso; sin probar en el site) |
| W12 | Cierre bloque 3 | done (2026-11-30: desplegado 11.8.0 en `david-dev` y probado; People a 420 px corregido; calibración anotada en la Definición; commit). Detalle previo: 2026-11-30: (1)-(9) corregidos en local, `validate` OK (486 tests), `forge lint` sin errores; sin commit ni deploy. `reviewer` y `security` NO APROBADO: la calibración en Open permite atribuir respuestas peer por diferencia (`getInsights.ts:61`); corregido (decisión del usuario: calibración solo en Closed), falta repasar con `security`. Avisos sin corregir: `closeReview` responde error si `buildDetail` falla tras cerrar; señal `context` del resumen calculada sobre toda la review y proyectos `asApp`; guardrail no filtra comparaciones ni `4/10`; la guarda de anonimato no detecta `assignmentId`/`answerId`; Historial: probado en `david-dev` (2026-11-30) con la review `Demo (simulated)`, de respuestas inventadas (no enseñar sin permiso): Insights, `View answers`, filtro de proyecto, temas, heatmap, calibración, `Close review` y 5 resúmenes OK; acciones Rovo responden (solo vistas sin datos). Corregir: (1) panel muestra `A · 3` y `A:` en vez de `Peer A`; (2) estilo inline bloqueado por CSP; (3) `Self:` suelto sin comentario; (4) temas `mostly X` con proyectos empatados; (5) distribución redondea la media sin decimal (dos 3.5 caen en 3 y 4); (6) a 420 px se corta; (7) el resumen repite la expresión `Context notes` del prompt (D-08); (8) `createdBy` en `ReviewDetailView` lleva un accountId (decisión del usuario pendiente); (9) modales invisibles en `npm run dev`. Sin verificar: filtro de equipo, `retryCount`, latencia de temas frente a 25 s, permisos de manager |
| W13 | FV-7 demo (∥ FV-8 si hay margen) | en curso (2026-11-30: D2 en borrador en `docs/DEMO.md`, sin ensayar ni commit; `validate` OK, `forge lint` sin errores (avisa de major). D1 y D3 pendientes de decisiones del usuario: cuentas que responden, datos semilla, entorno de grabación. Entre Cassi, Alana y Max ya hay incidencias compartidas en el periodo; David, Alvaro y Elena no tienen ninguna). Usuario (2026-11-30): sin vídeo ni Devpost (lo hace el equipo a mano), datos semilla sí, producción todavía no, arreglar lo detectado. Hecho en local, sin commit ni deploy: la app ya no abre en `Insights`. Pendiente: prueba de TWG sobre otros usuarios (D-10), datos semilla, decidir `Insights` (FV-9). `security` repasó la calibración: la corrección de Open aguanta, pero en Closed una sola lectura puede atribuir una etiqueta peer (`buildCalibration.ts`), pendiente de decisión. Después: calibración solo con participación (hecha, `validate` OK, sin commit). Sonda D-10 en `david-dev` 11.11.0 (copia temporal en el scratchpad, `git worktree`; retirar): el grafo da las incidencias de David y Elena (22/22 y 4/4 de Jira) y 0 de Cassi, Alana y Max (Jira: 10, 30, 31); páginas sí de todos. Causa sin saber (¿incidencias antiguas?): repetir tras crear las 9 incidencias semilla en `MC` (sin confirmar). Usuario creó un segundo Jira Team (Cassi, Alana, Max fuera del primero). Creadas `MC-62`..`MC-70`; el grafo las devuelve todas (incidencias recientes: 100 % de las de Jira; las de muestra antiguas, no) → migrar incidencias y comentarios a TWG; páginas siguen en CQL. Sonda retirada y `david-dev` redesplegado con los cambios de hoy. Pendiente: migración A-TWG, 4 reviews semilla con respuestas simuladas (autorizado), `Insights` FV-9 después; el usuario dice no ver nada: confirmar qué pantalla. Hecho después (2026-11-30, `david-dev` 11.16.0, sin commit): A-TWG migrada (`validate` OK, 489 tests; guardar 2,7–4 s en el site) y datos semilla cargados con código temporal ya retirado (`Q3 2026 results`, `Q4 2026 results`, `Q4 check-in`, `Draft check`, todas `(simulated)`; sobra un Draft duplicado `Q4 2026 results (simulated)`). Equipos: `Fairview Demo Team` y `Fairview Demo Team C`. Abierto: el wizard solo lista equipos del HR admin; la Definición no recoge la calibración solo con participación; `1 shared work items` (plural); límites de A-TWG (50 incidencias por lista, orden no documentado). Después: plurales corregidos (`validate` OK, 490 tests; sin desplegar), calibración anotada en la Definición y commit de todo. Los motivos ya guardados conservan el plural antiguo |
| W14 | Contrato FV-9 (Insights entre periodos) | contrato listo en `contracts/block4.md`, `typecheck` OK, sin commit; faltan las respuestas del usuario a Q1–Q15 antes de W15 (2026-11-30: pedido por el usuario antes de cerrar FV-0…FV-7. Plurales desplegados en `david-dev` 11.17.0. El artefacto de wireframes de la Definición no se puede leer y no hay PNG de esta pantalla: textos en inglés provisionales) |
| W15 | Implementación FV-9 (D ∥ U) | done (2026-11-30: Q1–Q15 aceptadas, D-18; sin commit) |
| W16 | Resolver, cableado y cierre FV-9 | en curso (commit `77f27dd`, desplegado `david-dev` 11.18.0 y probado como HR: la pantalla, el rango y el filtro de equipo cargan en ~1 s. `Test 2` (Closed, sin respuestas, periodo 2027) es la más reciente: KPIs vacíos y temas ocultos, así que temas y su latencia siguen sin probar; `Demo (simulated)` también sale. Decisión del usuario (2026-11-30): no borrar; al terminar el desarrollo se desinstala y reinstala la app y se prueba desde cero. Probar entonces los temas, con al menos dos reviews cerradas con comentarios sobre 3 o más personas. Pruebas visuales con Playwright (`david-dev` 11.19.0): corregidos el mapa de calor a 1024 px y el menú `Reviews` desde el detalle. Antes: 2026-11-30: `validate` OK, 537 tests; `forge lint` sin errores; `reviewer` y `security` APROBADO, incluida la calibración. Falta commit, deploy y prueba en `david-dev` (latencia de `Last 2 years` y temas frente a 25 s, sin medir). Textos confirmados por el usuario (2026-11-30): cabeceras `Competency`, `Team`, `Review`, `Period`. Un manager sin nadie en reviews cerradas ve error al abrir la app. W14: Q1–Q15 respondidas) |

Calendario objetivo: bloque 1 (W0–W4) 28 nov–3 dic · bloque 2 (W5–W8) 4–9 dic · bloque 3 (W9–W12) 10–15 dic · W13 16–19 dic · vídeo y margen 20–22 dic.

## 2. Decisiones aplicadas (2026-11-28)

| ID | Decisión | Efecto en el plan |
|---|---|---|
| D-01 | Sin notificaciones: al lanzar, las tareas aparecen en **My reviews** | `launchReview` solo cambia estado y fija `launchedAt` |
| D-02 | `scheduledTrigger` horario que cierra por fecha `windowCloses` | FV-5: trigger sin contexto de usuario; solo transición de estado + resúmenes |
| D-03 | Calibración = solo agregados (grupos ≥ 3), nunca autores | FV-5 |
| D-05 | `View answers` = panel dentro de Insights; página completa en FV-8 | FV-5 |
| D-08 | Confirmada en parte (2026-11-29): Forge LLM bajo «by Rovo» en sugerencias y resúmenes; sugerencias desde Jira, Confluence, Bitbucket y Goals; agente solo chat con acciones. Enlaces manuales: se verifica el periodo solo en Jira/Confluence del site | W5 añade el spike S3 (Bitbucket, Goals, LLM en resolver); G-I usa LLM |
| D-10 | Aceptada (2026-11-28): work items y comentarios por REST de Jira, páginas por CQL de Confluence (`asUser`, por periodo), objetivos con consultas TWG curadas sin filtro de periodo. Sin registro ni trigger. Detalle en `contracts/spike-d10.md` | FV-2: sin `provisioning/**`; R1 añade los scopes del spike |
| D-04 | Revisada (2026-11-28): el manager queda sin resolver en el MVP; su exclusión se cubre con tests y se explica en la demo | A-I retira la consulta persistida de manager |
| D-07 | Periodo de demo dentro del contenido real (propuesta: oct–dic 2026), tras comprobar sus fechas | W13; sustituye ene–mar 2027 |
| D-11 | Abierta (texto de `Review rules`) | No bloquea; se deja vacío |

## 3. Patrones a imitar

| Categoría | Fuente | Patrón |
|---|---|---|
| Caso de uso | `src/assignment/domain/services/assignPeers.ts` | Función async pura con `dependencies` inyectadas por puerto |
| Puertos | `src/assignment/domain/ports.ts`, `src/review/domain/ports.ts` | Interfaces por entidad; sin Forge |
| Resolver | `src/review/resolvers/removePeer.ts` + `src/identity/resolvers/guardHrAdmin.ts` | Reducir `context`, guarda de rol, `Result<T>`, `console.error` antes de `err` |
| Registro | `src/app/resolvers.ts` | Mapa `functionKey → handler` |
| SQL | `src/review/infrastructure/sqlReviewRepository.ts`, `src/shared/infrastructure/sql/schema.ts` | Una query por statement, DDL idempotente |
| TWG | `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` | Operación `Fairview_<Op>`, test con fetch falso |
| Tests | `src/assignment/domain/services/__tests__/assignPeers.test.ts` | Jest, puertos falsos, `__tests__` junto al servicio |
| UI | `static/frontend/src/features/reviewDetail/**`, `components/LabeledField.tsx` | Componente ≤ 100 líneas, `cssMap` en el mismo `.tsx`, hooks + ports |

---

**Añadido el 2026-11-29 (confirmado por el usuario):** en W6, tarea `A-TWG · domain-impl`: pasar las señales de `src/assignment/infrastructure/**` (FV-2) a Teamwork Graph según el resultado de la prueba en el site. No comparte ficheros con las demás tareas de W6.

---

## Bloque 1 — FV-2 ∥ FV-3

### W0 — Preflight y spikes (todo ∥)

**P0 · orquestador** — Pedir confirmación para commit de los cambios FV-1 pendientes (`git status`). Sin commit no se lanza W2.

**S1 · general-purpose (sonnet) · solo lectura** — Spike D-10.
- Pregunta: ¿cómo obtiene la app las señales de colaboración (work items compartidos, comentarios cruzados, páginas coeditadas, objetivos compartidos) y el manager `reports-to` **sin pasos manuales del evaluador**?
- Investigar en docs de Forge/Teamwork Graph: (a) consultas GraphQL TWG estándar sin registro previo; (b) registrar `cypher-queries` desde un trigger de ciclo de vida `avi:forge:installed:app` con `asApp()`; (c) declararlas en el manifest si existe ese soporte; (d) calcular las señales con REST de Jira/Confluence (JQL por periodo) como plan B.
- Salida: `.claude/plans/contracts/spike-d10.md` (≤ 60 líneas): opción recomendada, scopes exactos, ejemplo de llamada, límites. No escribe código.

**S2 · general-purpose (sonnet) · solo lectura** — Spike D-08.
- Confirmar en docs: módulo `action` (inputs, `function`, `actionVerb`), vínculo `rovo:agent.actions`, contexto del usuario en la acción, y si un resolver puede generar texto con un LLM (p. ej. Forge LLM API) para «Suggested by Rovo» y «Summary by Rovo» desde la UI.
- Salida: `.claude/plans/contracts/spike-d08.md` (≤ 60 líneas): fragmento de manifest válido, firma del handler, qué parte va por agente y qué por backend, scopes.

**Verificación W0:** ambos ficheros existen; el orquestador actualiza §2 y `docs/DECISIONS.md` con el resultado.

### W1 — Contrato (un solo agente)

**C1 · architect** — Contratos de FV-2 y FV-3 juntos (dueño único de tipos).
- Lee: este plan §2, `spike-d10.md`, `src/shared/types/{api,domain}.ts`, `src/{assignment,review,answer}/domain/{entities,ports}.ts`.
- Posee: `src/shared/types/**`, `src/{assignment,review,answer}/domain/{entities,ports}.ts`, `.claude/plans/contracts/block1.md`.
- Hace: DTOs `LaunchReviewRequest/Response`, `MyAssignmentsView` (card por review Open, tareas pendientes, estado `Not started`/`x of N answered`, sin enviadas), `AssessmentFormView` (rol `Self|Peer`, `Anonymous to X`, deadline, preguntas, respuestas guardadas, índice de reanudación), `SaveAnswerRequest`, `SubmitAssignmentRequest`. Puertos `AnswerRepository`, `CollaborationSignalsGateway` según S1. `block1.md` = tabla de tareas W2/W3 con ficheros exactos y firmas.
- Valida: `npm run typecheck`.

### W2 — Implementación (∥, 6 agentes)

**A-D · domain-impl** — FV-2 dominio.
- Posee: `src/assignment/domain/services/**`, `src/review/domain/services/launchReview.ts` + tests.
- Hace: motivo legible con las 4 señales (omitir las de valor 0, p. ej. `"14 shared work items · 22 comments"`); etiquetas `Peer A/B/C` en **orden aleatorio estable** por persona (barajado determinista con semilla `reviewId+revieweeId`, no por score); `launchReview` (solo Draft→Open, fija `launchedAt`, sin vuelta atrás).
- Tests: límite 3, fallback de equipo con menor carga, exclusión propio/manager, motivo, etiquetas estables y no ordenadas por score, launch solo desde Draft.
- Valida: `npx jest src/assignment src/review`.

**A-I · domain-impl** — FV-2 infraestructura.
- Posee: `src/assignment/infrastructure/**`, `src/review/infrastructure/sqlReviewRepository.ts` (solo métodos de launch), `src/participant/infrastructure/**` (solo manager).
- Hace: gateway real de señales dentro de `periodFrom..periodTo` según `spike-d10.md`; persistencia de estado OPEN; en `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` retira la consulta persistida de manager (`queryKey` inválida y `catch` que oculta el error) y devuelve el manager sin resolver (D-04).
- Valida: `npx jest src/assignment/infrastructure src/participant/infrastructure`.

**A-U · ui-impl** — FV-2 UI.
- Posee: `static/frontend/src/features/reviewDetail/**`.
- Hace: `Launch review` habilitado en Draft con modal de confirmación ADS; tras lanzar, abrir Insights (estado vacío `No insights yet` hasta FV-5); mostrar `reason` del peer (tooltip del chip).
- Valida: `npx eslint static/frontend/src/features/reviewDetail`.

**B-D · domain-impl** — FV-3 dominio.
- Posee: `src/answer/domain/services/**` + tests.
- Hace: `saveAnswer` (rating 1–5, comentario opcional, `updatedAt`, solo el reviewer de la asignación, solo review Open), `submitAssignment` (todas respondidas), `resumeAtFirstUnanswered`, `buildMyAssignments` (oculta enviadas). Evidencias en Self opcionales.
- Valida: `npx jest src/answer`.

**B-I · domain-impl** — FV-3 infraestructura.
- Posee: `src/answer/infrastructure/**`.
- Hace: `SqlAnswerRepository` (upsert por `assignmentId+questionId`), lectura de asignaciones del usuario.
- Valida: `npx jest src/answer/infrastructure`.

**B-U · ui-impl** — FV-3 UI.
- Posee: `static/frontend/src/features/{myReviews,answerForm}/**`, `static/frontend/src/pages/{MyReviewsPage,AssessmentPage}.tsx`.
- Hace: cards de My reviews con `Start`/`Continue`; formulario una pregunta por pantalla, barra de progreso, etiquetas `Self` y deadline, escala `Far below · Below · Meets · Above · Far above`, comentario, guardado automático (debounce en hook), Continue en primera sin responder. Textos de `docs/wireframes/*.ocr.txt`. Usa adapter falso del puerto.
- Valida: `npx eslint static/frontend/src/features/myReviews static/frontend/src/features/answerForm static/frontend/src/pages`.

### W3 — Cableado (∥, 2 agentes)

**R1 · domain-impl** — Resolvers FV-2 + FV-3 y registro.
- Posee: `src/{assignment,review,answer}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml` (scopes de S1 vía herramientas Forge, trigger de instalación si aplica).
- Hace: `launchReview` (HR admin), `getMyAssignments`, `getAssessment`, `saveAnswer`, `submitAssignment` (permiso reviewer); `Result<T>`, sin excepciones.
- Tests: permiso denegado devuelve `err`; ninguna respuesta incluye `reviewerId` de peers.
- Valida: `npm run typecheck && npx jest`.

**U1 · ui-impl** — Cableado frontend.
- Posee: `static/frontend/src/{ports,adapters,app}/**`.
- Hace: ports + adapters `@forge/bridge` para los resolvers nuevos; rutas `My reviews` y formulario en `App.tsx`.
- Valida: `npm --prefix static/frontend run validate`.

### W4 — Cierre del bloque (orquestador)

1. `npm run validate` y `forge lint`; si fallan, un `domain-impl`/`ui-impl` con el error exacto.
2. ∥ `reviewer` y `security` sobre `git diff` (prompt: «revisa solo el diff, ≤ 20 líneas, solo hallazgos con fichero:línea»).
3. Con confirmación: `forge deploy -e development` (+ `forge install --upgrade` si hay scopes). Comprobar en navegador contra `docs/wireframes/` y consola limpia.
4. Actualizar `docs/SLICES.md` (criterios FV-2/FV-3) y §1 de este plan. Proponer commit.

---

## Bloque 2 — FV-4 ∥ FV-6a

### W5 — Contrato
**C2 · architect** — Lee `spike-d08.md`, `block1.md`. Posee `src/shared/types/**`, `src/{evidence,rovo}/domain/{entities,ports}.ts`, `contracts/block2.md`. DTOs `Evidence` (JIRA|CONFLUENCE|BITBUCKET|GOAL|LINK, url obligatoria), `SuggestEvidenceRequest/Response`, puerto `RovoGateway.suggestEvidence`, contrato de la acción Rovo. Valida `npm run typecheck`.

### W6 — Implementación (∥, 5 agentes)
- **E-D · domain-impl** — `src/evidence/domain/services/**`: `validateEvidence` (Peer + nota 1 o 5 ⇒ ≥ 1 evidencia; tipos; URL), `filterEvidenceByPeriod`. `src/insight/domain/services/anonymizePeerAnswers.ts` (sin `accountId`, oculto si < 3 de 3). Tests obligatorios. Valida `npx jest src/evidence src/insight`.
- **E-I · domain-impl** — `src/evidence/infrastructure/**`: persistencia de Evidence. Valida `npx jest src/evidence/infrastructure`.
- **E-U · ui-impl** — `static/frontend/src/features/answerForm/evidence/**`: panel `Suggested by Rovo` (violeta), checkbox + título enlazado (`target="_blank" rel="noopener noreferrer"`), `+ Add evidence by link`, etiqueta `Anonymous to X`, bloqueo de `Next` en 1/5 sin evidencias, confirmación verde. Valida eslint de la carpeta.
- **G-D · domain-impl** — `src/rovo/domain/services/guardrailRovoOutput.ts` + tests (rechaza notas numéricas, rankings, orden de personas, evidencias fuera de periodo, identidades de peers). Valida `npx jest src/rovo`.
- **G-I · domain-impl** — `src/rovo/infrastructure/**`: `RovoGateway.suggestEvidence` según S2 (TWG/REST filtrado por periodo; LLM solo si S2 lo confirma). Valida `npx jest src/rovo/infrastructure`.

### W7 — Cableado (∥)
- **R2 · domain-impl** — `src/{evidence,rovo,answer}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml` (módulos `action` y su vínculo con `rovo:agent`): `suggestEvidence`, `saveAnswer` con validación de evidencias, acción Rovo `suggest-evidence` con permisos. Test de auditoría: ninguna respuesta contiene `accountId` de autor peer.
- **U2 · ui-impl** — ports/adapters de evidencias y montaje del panel en el formulario.

### W8 — Cierre del bloque
Igual que W4. `security` es obligatorio (anonimato y evidencias).

---

## Bloque 3 — FV-5 ∥ FV-6b

### W9 — Contrato
**C3 · architect** — Posee `src/shared/types/**`, `src/insight/domain/{entities,ports}.ts`, `contracts/block3.md`. DTO `ReviewInsightsView` (filtros equipo/proyecto, 4 KPIs, `Ratings by person` con `Self`, `Peers avg`, `Gap`, `Evidence`, panel `View answers` inline (D-05), distribución, temas, heatmap con señal de contexto, calibración solo agregada ≥ 3 (D-03)), evidencias de compañeros nunca una a una: solo cuántas respuestas las llevan (D-03, decisión del 2026-11-30), `PersonSummary`, `CloseReviewRequest`. **Este DTO se congela antes de W10** porque FV-6b lo consume.

### W10 — Implementación (∥, 5 agentes)
- **I-D · domain-impl** — `src/insight/domain/services/{aggregateReview,closeReview,buildThemesAndHeatmap,buildCalibration}.ts` + tests (3/3, ≥ 3 personas, KPIs, sin autores).
- **I-I · domain-impl** — `src/insight/infrastructure/**`: consultas agregadas y `PersonSummary`.
- **I-U · ui-impl** — `static/frontend/src/features/insights/**`: KPIs, tabla, panel View answers, distribución, temas, heatmap; People/Details en solo lectura y `Close review` (HR).
- **S-D · domain-impl** — `src/rovo/domain/services/{summarizePerson,detectThemes}.ts` + tests, pasando por `guardrailRovoOutput`.
- **S-I · domain-impl** — `src/rovo/infrastructure/**`: resúmenes y temas según S2.

### W11 — Cableado (∥)
- **R3 · domain-impl** — `src/{insight,rovo}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml`: `getInsights` (HR todo, manager solo su equipo), `closeReview` (HR), `scheduledTrigger` horario de cierre por fecha (D-02) que genera `PersonSummary`, acciones Rovo de resumen/temas/heatmap.
- **U3 · ui-impl** — ports/adapters de insights; panel `Summary by Rovo` (violeta, sin botones violeta).

### W12 — Cierre del bloque
Igual que W8.

---

## Bloque 4 — FV-7 (∥ FV-8 si hay margen)

### W13
- **D1 · orquestador (con confirmación)** — Datos semilla creíbles en el site según `docs/SEED_DATA.md`, con periodo de la review de demo dentro del rango de los datos reales del grafo.
- **D2 · general-purpose (sonnet)** — Guion de demo < 5 min en `docs/DEMO.md` recorriendo: crear review → asignación explicada → launch → self → peer con evidencia obligatoria → close → insights → agente Rovo.
- **D3 · orquestador** — Recorrido completo en navegador sin errores de consola; `forge deploy -e production` y enlace de instalación (con confirmación).
- ∥ **FV-8** (solo si W12 cerró antes del 16-dic): mismo patrón de olas con `contracts/block4.md`.

## Validación por ola de cierre

```bash
npm run validate
forge lint
```

## Riesgos

| Riesgo | Prob. | Mitigación |
|---|---|---|
| Señales REST/CQL: muchas llamadas por candidato (límites de tasa y timeout sin medir) | Media | Acotar candidatos y páginas; medir en W4 |
| S2: un resolver no puede generar texto con LLM | Media | Sugerencias desde TWG/REST; resúmenes y temas solo vía agente Rovo con acciones |
| Site sin `reports-to`: exclusión de manager no demostrable | Media | Asumirlo en la demo; regla cubierta por tests |
| Dos agentes editan el mismo fichero | Baja | Dueño único por ola (§0.5) |
| Fallos visuales no detectados por `validate` | Media | Navegador contra PNG en cada cierre de bloque |

## Acceptance
- [ ] Criterios de FV-2…FV-7 de `docs/SLICES.md` cumplidos
- [ ] `npm run validate` y `forge lint` limpios en cada cierre
- [ ] `security` sin hallazgos de anonimato
- [ ] Demo y enlace de instalación antes del 2026-12-22 12:00 PST
