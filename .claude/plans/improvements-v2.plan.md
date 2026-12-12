# Plan: Improvements v2

**Fuente**: [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) · decisiones en `docs/DECISIONS.md` («Improvements v2 (2026-12-12)») · capturas en `docs/wireframes/v3/` · pendientes en `docs/PENDIENTE.md` §4
**Complejidad**: Media (casi todo frontend; una tarea de backend)
**Entrega**: Codegeist, 2026-12-22 12:00 PST

## Cómo usar este plan (para gastar lo mínimo)

- **Una sesión nueva por tarea (S1…S9)**, en el orden de la tabla. Arranca con `/clear` y pega el prompt base.
- Modelo **Sonnet** (`/model sonnet`) en todas. Sin subagentes, salvo `reviewer`/`security` en S5 y S9.
- **No releas Confluence ni Figma**: lo necesario está aquí y en `docs/wireframes/v3/*.png`. Vuelve a Confluence solo si encuentras una contradicción.
- Lee **solo los ficheros listados** en la tarea. Usa `codebase-memory-mcp` (`search_graph`, `get_code_snippet`) antes de abrir ficheros enteros.
- Al terminar cada tarea:
  1. `npm run validate` y `forge lint`.
  2. Revisión visual con Playwright contra el PNG indicado. Antes, comprueba que `forge tunnel` está en marcha.
  3. Commit en inglés, en el estilo de `git log`: frase en imperativo y `(Improvements v2 §NN)`.
  4. Marca la tarea `[x]` aquí y su fila en `docs/PENDIENTE.md` §4.

**Prompt base** (sustituye `Sx`):

> Ejecuta la tarea Sx de `.claude/plans/improvements-v2.plan.md`. Lee solo esa tarea, las «Reglas comunes» y los ficheros que lista. Al acabar, valida, revisa en el navegador, haz commit y marca la tarea.

## Reglas comunes

- **Fondo blanco**: `app/App.tsx` no pinta fondo (`transparent`) y se ve el blanco de Jira. Contenedores **con borde**. NO apliques v2 §02: las capturas tienen el gris, ignóralo.
- **Migas**: solo la página padre, con su nombre de menú (`Performance reviews`, `Pending reviews`), en todas las páginas de detalle.
- Cada frame de Figma tiene encima la imagen de la app actual. Si dudas de qué cambia, compara las dos (nodos en `docs/wireframes/v3/README.md`).
- Rovo con el **estilo de IA de ADS**: `color.background.discovery` + `color.border.discovery`; tarjetas internas en `elevation.surface`. El violeta de marca solo en gráficos.
- Textos de UI **exactamente** como en v2 (citados en cada tarea). No inventes textos; si falta uno, `TODO` + pregunta.
- `cssMap` en el mismo `.tsx`; sin `any`; sin hex fuera del módulo de paleta; componentes de ~100 líneas.
- `@atlaskit/icon/core/*` es CommonJS: envuélvelo con `atlaskitIcon` (`features/reviewWizard/components/atlaskitIcon.ts`) o la app se queda en blanco. `validate` no lo detecta: compruébalo en el navegador.
- **Dependencias nuevas** (`@atlaskit/dynamic-table`, `@atlaskit/logo`): instálalas en `static/frontend` solo en la tarea que las necesite y nómbralas en el commit. Mide `npm run build:frontend` antes y después.
- Git: sin `git add -A`, `git checkout` ni `git stash`. Añade solo tus rutas, sin líneas de atribución. Push solo si el usuario lo pide.
- **Deploy nunca sin confirmación** (`forge deploy -e david-dev`). No lances ni cierres reviews de prueba sin permiso.
- Los hooks piden datos antes de la primera edición de cada fichero: dalos y reintenta.
- Si una tarea cambia asignación, anonimato, umbrales, evidencias o estados, revisa `Review rules` (D-11). Ninguna de este plan debería hacerlo.

## Patrones que hay que seguir

| Categoría | Fuente | Patrón |
|---|---|---|
| Cabecera de página | `static/frontend/src/components/PageHeader.tsx` | Migas, título y acciones a la derecha (P-6) |
| Tablas | `static/frontend/src/components/DataTable.tsx` | Tabla propia, no `DynamicTable`; S4 decide para S4 y S6 |
| Estado de UI recordado | `static/frontend/src/hooks/useRememberedToggle.ts` | Persistencia local por clave |
| Autosave | `static/frontend/src/features/answerForm/use-cases/createAnswerSaver.ts` | Ya existen el debounce y `SaveState` (`idle`/`saving`/`saved`/`error`) |
| Rovo | `static/frontend/src/components/RovoLabel.tsx` | Etiqueta `Suggested by Rovo` |
| Empty state | `static/frontend/src/features/reviewDetail/components/DraftInsights.tsx` | `@atlaskit/empty-state` con la ilustración de marca |
| Resolvers (solo S5) | `src/*/resolvers` | `Result<T>`, `console.error` antes de devolver el error, sin consultas por elemento |

## Tareas

| # | Bloque v2 | Tamaño | Estado |
|---|---|---|---|
| S1 | 07 Formulario de evaluación | M | [x] |
| S2 | 04 Wizard (sin Rovo) + 05 Modal de lanzar | M | [x] |
| S3 | 04 Rovo en modal (paso Questions) | M | [x] |
| S4 | 06 Detalle: cabecera, People Draft, Insights sin selectores | M | [ ] |
| S5 | 06 Tooltip de compañeros vacío (investigar) | S–M, backend | [ ] |
| S6 | 03 Lista de reviews: orden y filtros | M | [ ] |
| S7 | P-1 Rovo con estilo IA en Insights | S | [ ] |
| S8 | 01 Empty states | S–M | [ ] |
| S9 | Cierre: revisión, docs y comprobación del flujo | S | [ ] |

S2 y S3 tocan la misma carpeta (`reviewWizard`): van una detrás de otra. S6 depende de la decisión de tabla de S4. El resto es independiente.

Rutas de frontend relativas a `static/frontend/src/`.

---

### S1 — Formulario de evaluación (v2 §07) · captura `07-answer-form.png`

**Ficheros**: `features/answerForm/AssessmentForm.tsx`, `components/FormActions.tsx`, `components/QuestionStep.tsx`, `components/QuestionCard.tsx`, `evidence/EvidencePanel.tsx`, `evidence/EvidenceItem.tsx`, `evidence/EvidenceSourceLabel.tsx`, `evidence/evidenceTypeLabel.ts`, `evidence/EvidenceStatus.tsx`.

1. **Quita `Save`** en `FormActions.tsx`. El estado `Saving…`/`Saved` ya existe junto a las acciones: déjalo. Si `navigation.save` no se usa en otro sitio, elimínalo.
2. **Error de autosave**: con `saveState.kind === 'error'`, muestra `Couldn't save your changes. Check your connection and try again.` como `SectionMessage` error debajo de la tarjeta (ver el punto 5).
3. **Reparto**: pregunta 2/3 y evidencias 1/3 (rejilla `2fr 1fr`; una columna en pantallas estrechas).
4. **Columna de evidencias**: fondo `color.background.discovery`, borde `color.border.discovery` y `radius.large`. Las tarjetas internas, en `elevation.surface` con borde.
5. **Mensajes** (`SectionMessage` de evidencia 1/5, éxito y error): debajo de la tarjeta de la pregunta y con su mismo ancho, ni dentro ni encima.
6. **Icono por tipo**, junto a la etiqueta del tipo:
   - Jira, Confluence y Loom: logos de ADS (`@atlaskit/logo`, tamaño `xsmall`).
   - Comentarios: `@atlaskit/icon/core/comment` envuelto con `atlaskitIcon`.
   - Otros tipos: sin icono.

   Mapea desde `evidenceTypeLabel.ts`.
7. **Etiqueta**: el tipo completo (`Jira work item`, `Confluence page`, `Loom video`, `Jira comment`) · clave · y estado, fecha o duración **solo si el DTO ya los trae** (`Done Nov 28`, `6 min · Nov 14`). Lo que falte se anota en `PENDIENTE.md` §4: no se añade backend en esta tarea.

**Verificar**: un formulario abierto, a 1440 y 800 px, contra `07-answer-form.png` (ignorando el botón Save de la captura).

### S2 — Wizard y modal de lanzar (v2 §04 sin Rovo, §05) · capturas `04-wizard-details.png`, `04-wizard-people.png`, `05-launch-modal.png`

**Ficheros**: `features/reviewWizard/ReviewWizard.tsx`, `features/reviewWizard/hooks/useReviewWizard.ts`, `components/WizardSteps.tsx`, `components/DetailsStep.tsx`, `components/PeopleStep.tsx`, `components/TeamCard.tsx`, `components/ScrollArea.tsx` (solo si PeopleStep lo usa), `components/PageHeader.tsx`, `features/reviewDetail/components/LaunchReviewModal.tsx`.

1. **Cabecera**: `Cancel` · `Back` · `Next` en las acciones del `PageHeader`, a la altura del título `New performance review`. Quita los botones de abajo.
   - `Back` (apariencia default) aparece solo en los pasos 2 y 3 y vuelve atrás sin perder lo introducido.
   - En el paso 3: `Cancel` · `Back` · `Save review` (captura `04-wizard-questions.png`).
   - Migas: `Performance reviews` (antes, `Reviews / New review`).
   - Paso Questions: `Draft questions with Rovo` con el icono de destello y `Add question` con `+` (los iconos, envueltos con `atlaskitIcon`).
   - Tarjeta de equipo seleccionada: fondo y borde azules (`color.background.selected`, `color.border.selected`).
2. **Stepper**:
   - No visitado: número y nombre en gris.
   - Pasado: número azul y nombre en el color de texto por defecto.
   - Actual: número azul; es el **único** paso con el nombre en azul.
3. **Details**:
   - Placeholder del nombre: `e.g. Q1 2027 Engineering review`.
   - `From`/`To` y `Opens`/`Closes` en parejas, con ancho fijo (~200 px) y sin estirarse.
4. **People**: la rejilla de equipos sin scroll propio (hace scroll la página) y tarjetas alineadas arriba, con la misma altura en cada fila.
5. **Modal de lanzar**: el orden es título · párrafo · `SectionMessage` warning · botones.

**Verificar**: los 3 pasos (`04-wizard-details.png`, `04-wizard-people.png`, `04-wizard-questions.png`) y el modal, lanzando antes de `windowOpens`.

### S3 — Rovo en modal en el paso Questions (v2 §04; sustituye a P-2) · sin captura

**Ficheros**: `features/reviewWizard/components/QuestionsStep.tsx`, `RovoQuestionsPanel.tsx`, `RovoBriefForm.tsx`, `RovoRefineForm.tsx`, `RovoStatus.tsx`, `SuggestionResults.tsx`, `SuggestionFooter.tsx`, `SuggestionCard.tsx`, `ReplaceQuestionsModal.tsx`, `hooks/useQuestionSuggestions.ts`.

1. `Draft questions with Rovo` abre un `Modal` de ADS con `width="large"`, que sustituye a la columna lateral.
2. Dentro del modal:
   - el brief;
   - la generación como **esqueleto con estilo IA** (filas de esqueleto sobre `color.background.discovery`, sin spinner);
   - la revisión de sugerencias, con las casillas actuales.
3. Pie: `Cancel` y el botón primario actual (`Add N to questions` / `Replace current questions`). El paso 3 no cambia hasta confirmar.
4. **Cerrar o cancelar descarta** las sugerencias: resetea `useQuestionSuggestions` al cerrar. Decide si el contador de 5 cambios se reinicia o se conserva por review y anótalo en `DECISIONS.md` (P-2).
5. No apiles dos modales: la confirmación de `ReplaceQuestionsModal` va dentro del mismo modal.
6. Actualiza la nota de implementación de P-2 en `DECISIONS.md`.

**Verificar**: generar, refinar, añadir y cancelar con `Fairview Demo Team`.

### S4 — Detalle de la review (v2 §06) · captura `06-draft-people.png`

**Ficheros**: `features/reviewDetail/components/ReviewHeader.tsx`, `DeleteReviewButton.tsx`, `PeopleTab.tsx`, `PeerChip.tsx`, `FewPeersNotice.tsx`, `features/insights/components/RatingsToolbar.tsx`, `FilterSelect.tsx`, `InsightsFilters.tsx` (solo lo que usa la pestaña Insights de una review), `components/DataTable.tsx`.

1. `Delete` (Draft) con el icono de papelera como `iconBefore`.
2. People en Draft:
   - **Quita los KPIs**: deja solo la línea `N users · N peer reviews`.
   - Más espacio entre `User`, `Manager` y `Peers · from Teamwork Graph`, y menos entre tags.
   - El icono de aviso, centrado en vertical con los tags.
3. Pestaña Insights (Open y Closed):
   - **Quita los selectores** de orden y filtro.
   - Orden por cabecera, con flecha de dirección.
   - Búsqueda `Search users` encima de la tabla; filtros al lado solo si hacen falta, con `Clear filters` si hay alguno activo.
   - Elige entre: (a) instalar `@atlaskit/dynamic-table` y migrar la tabla, o (b) añadir cabeceras ordenables a `DataTable` con el aspecto de `DynamicTable`. v2 pide `DynamicTable`, así que prefiere (a) salvo que rompa el diseño de P-6. Anota la decisión en `DECISIONS.md`: la sigue S6.
   - Los filtros de Insights **generales** no entran (v2 solo habla de la pestaña de la review).

**Verificar**: People de una Draft contra `06-draft-people.png` e Insights de una Closed.

### S5 — Tooltip de compañeros vacío (v2 §06, «To check») · backend

**Contexto**: commits `5d9d46a` y `a91cae5` (fallo de señales de colaboración con Fairview Demo Team).

1. Reproduce en `david-dev` con el tunnel en marcha: ¿el resolver devuelve el tooltip vacío o falla y lo oculta?
2. Revisa los logs del tunnel (el código seguro de `a91cae5`).
3. Según lo que veas:
   - Si los datos de demo no tienen trabajo compartido: anótalo en `PENDIENTE.md` §5 y no toques código.
   - Si no se leen las señales: es un defecto. Arréglalo con test en `src/**/__tests__`, con `Result<T>` y sin consultas por elemento.
4. **No expongas `accountId`** (D-03). Si tocas resolvers, pasa el subagente `security` sobre el diff.

### S6 — Lista de reviews (v2 §03) · referencia `docs/wireframes/01-reviews-list.png`

**Ficheros**: `features/reviews/components/ReviewsTable.tsx`, `features/reviews/hooks/useReviews.ts`, `pages/ReviewsPage.tsx`, la tabla que se decidió en S4, y `hooks/useRememberedToggle.ts` como patrón.

1. Orden en `Name`, `Status`, `Period under review`, `People` y `Completed` (no en la columna de acciones).
2. Por defecto, `Period under review` con la más reciente primero y luego por estado. Recuerda el último orden del usuario en almacenamiento local.
3. Filtros encima de la tabla, a la izquierda:
   - búsqueda `Search reviews` (por nombre);
   - `Status` con selección múltiple (`Draft`, `Open`, `Closed`);
   - enlace `Clear filters` si hay alguno activo.
4. Sin resultados: empty state pequeño con el título `No reviews match your filters`, el texto `Try another name or status.` y el botón secundario `Clear filters`.
5. Ordena y filtra en el cliente sobre lo que ya devuelve el resolver (no son cálculos de negocio). Sin cambios en el backend.

### S7 — Rovo con estilo IA en Insights (sustituye a P-1)

**Ficheros**: `features/insights/components/RecurringThemes.tsx`, `features/crossPeriod/components/ThemesOverTime.tsx`, `features/insights/summary/SummaryByRovo.tsx`, `components/RovoLabel.tsx`.

1. Bloques de Rovo con `color.background.discovery` + `color.border.discovery` y tarjetas internas en `elevation.surface`. Un solo nivel: sin caja dentro de caja.
2. Mantén el pie `Generated by Rovo · may contain mistakes`.
3. Mismo aspecto que la columna de evidencias de S1.

### S8 — Empty states (v2 §01)

**Ficheros**: crea `components/AppEmptyState.tsx`, que envuelve `@atlaskit/empty-state` con ilustración opcional y una variante pequeña para búsquedas. Úsalo en `pages/PendingReviewsPage.tsx`, `pages/MyResultsPage.tsx`, `pages/CrossPeriodInsightsPage.tsx`, `pages/ReviewsPage.tsx` y `features/reviewWizard/components/PeopleStep.tsx`. Si encaja, migra `DraftInsights.tsx` y el empty state de S6.

| Vista | Título | Texto | Botón |
|---|---|---|---|
| Pending reviews | `You're all caught up` | `When a review opens, the self-review and peer reviews you need to complete will appear here.` | — |
| My results | `Your results will show up here` | `When a review you took part in closes, you'll see your self-review next to your peers' ratings, with the evidence behind them.` | — |
| Insights (menos de 2 cerradas) | `Trends need more than one review` | `Insights across reviews appear after your second closed review. Until then, you can see each review's results in its Insights tab.` | Secundario `View performance reviews` |
| Performance reviews (ninguna) | `Run your first fair review` | `Choose the teams and dates. Fairview suggests peers and evidence from the Teamwork Graph, and you can check everything before launching.` | Primario `New performance review` |
| Wizard › People (búsqueda sin resultados) | `No teams matched` | `Check the spelling or try another team name.` | — (ilustración pequeña) |

- Las ilustraciones las hará Elena. Hasta entonces, usa `assets/fairview-empty-review.svg` con un `TODO` que apunte a `PENDIENTE.md` §4 (fila 01).
- Settings no lleva empty state.

### S9 — Cierre

1. Subagente `reviewer` sobre el diff desde el commit anterior a S1 (y `security` si S5 tocó backend).
2. Recorre el flujo completo en `david-dev` (memoria «Final flow review»): crear, lanzar, responder, cerrar y ver Insights.
3. Actualiza `docs/PENDIENTE.md` §4 y `DECISIONS.md` si algo cambió.
4. Prepara un comentario para Elena en Improvements v2 sobre el fondo blanco. **No lo publiques sin confirmación.**

## Validación (todas las tareas)

```bash
npm run validate
forge lint
```

## Riesgos

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| `@atlaskit/dynamic-table` y `@atlaskit/logo` engordan el bundle (ya 1,6 MB) | Media | Importar solo lo necesario y medir el build antes y después |
| Pasar a `DynamicTable` rompe el diseño de P-6 | Media | Decidirlo en S4; la opción (b) es válida |
| Al pasar Rovo a modal se pierde el contador de 5 cambios (D-21) | Media | Decisión explícita en S3 |
| Las ilustraciones de Elena no llegan antes del 22-dic | Media | Usar la ilustración de v1 |
| El icono CommonJS deja la app en blanco | Media | `atlaskitIcon` y revisión en el navegador |
| Fallo de tunnel o de auth al revisar en el navegador | Alta | Comprobar el tunnel al empezar (memoria «david-dev tunnel») |

## Aceptación

- [ ] S1–S9 marcadas
- [ ] `npm run validate` y `forge lint` pasan en cada commit
- [ ] Cada pantalla, revisada en el navegador contra `docs/wireframes/v3/`
- [ ] `PENDIENTE.md` §4 («Improvements v2 sin hacer») cerrado o con lo que queda explicado
