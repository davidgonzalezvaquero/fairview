# Contrato bloque 4: FV-9 (Insights entre periodos)

Tipos: `shared/types/crossPeriod.ts`. Puertos: `insight/domain/{entities,ports}.ts` (`PeriodSlice`, `ParticipantListReader`). Autorizado por el usuario antes de cerrar FV-0…FV-7 (SLICES dice lo contrario). Sin wireframe ni PNG. Sin DDL ni cambios en `manifest.yml`. Lo marcado (Qn) es provisional.

## Reglas

- Solo reviews `CLOSED`. Una review = un periodo. Ningún número junta respuestas de varias reviews.
- HR admin: todo. Manager: en cada review, solo participantes con `managerAccountId` = actor (`resolveInsightScope(viewer, participants)`; su `FORBIDDEN` en una review solo la descarta). No HR sin nadie a cargo en ninguna review cerrada = `FORBIDDEN`, haya o no reviews. HR sin reviews = vista vacía.
- Orden: `periodTo`, `periodFrom`, `closedAt`, `id`. Primero alcance y equipo (fuera las reviews sin nadie), después el rango. `LAST_3_REVIEWS` = las 3 últimas; `LAST_2_YEARS` = `periodTo` >= hoy (UTC) menos 2 años (Q4). `reviews` sale de antigua a reciente.
- Equipo = `teamId` del **evaluado** en esa review. Opciones: equipos con nombre visible del alcance en cualquier review cerrada (no dependen del rango). Desconocido = `VALIDATION_ERROR`. Equipo sin nombre: sin opción ni fila, pero cuenta en `All teams`. `TeamNameReader` solo da equipos a los que pertenece el actor (`atlassianUserInTeams`, 25), y si falla devuelve vacío (sin opciones ni filas) (Q14).
- Fórmulas (D-15, con `calculateScores` y `groupAnswersByPerson(data)`) por review y selección (Q1); gap por persona = diferencia de sus medias ya redondeadas, como en `aggregateReview`:
  - `peerAverage`, competencia y celda de equipo: media de las respuestas peer de los elegibles (3/3), 1 decimal. Banda como en D-15.
  - Evidencia: % de respuestas peer de elegibles con evidencia. Gap: media de gaps por persona. Completion: enviadas / esperadas.
- Umbrales: selección con < 3 personas = todo `null` en esa review; métricas peer exigen >= 3 elegibles (celda, competencia, equipo y review); gap exige >= 3 elegibles con self (Q3).
- KPI = valor de la review más reciente mostrada; `change` = ese valor menos el de la anterior mostrada, restando valores ya redondeados (Q2). `direction` = signo del gap actual.
- Competencias: se unen por nombre sin espacios sobrantes ni distinguir mayúsculas; etiqueta de la review más reciente; ausente = `null` (Q5). Filas por nombre; equipos por nombre, nunca por valor. Con filtro, solo esa fila.

## Temas (Q6, Q7, Q8)

- Resolver propio. Se recalculan en cada visita, sin persistir (D-16). Solo las **dos** reviews más recientes mostradas: latencia acotada y una sola llamada al LLM.
- Una llamada a `DetectThemes` con comentarios de ambas (`listPeerComments`), para que los títulos sean comparables. Refs opacas `c1…`, asignadas alternando las dos reviews (el orden no delata el periodo); el LLM no sabe de qué periodo es cada una y no decide la tendencia.
- Cupo de 100 comentarios por review (`detectThemes` corta en 200 y dejaría fuera la última), repartidos por turnos entre evaluados, de forma determinista.
- Redacción: nombres de **todos** los participantes de las dos reviews; si falta uno, error sin llamar al LLM.
- `hidden` si no hay dos reviews o alguna tiene comentarios sobre < 3 personas.
- Un tema sale solo si en al menos una de las dos reviews toca >= 3 evaluados (no vale la unión).
- Peso = comentarios del tema / comentarios enviados de esa review. `UP` si sube >= 10 puntos, `DOWN` si baja >= 10, si no `STABLE`. Orden: peso reciente desc, título. No se envían pesos ni recuentos.

## Anonimato y atribución por diferencia

- Autores: sin personas, `personKey`, ids de asignación ni recuentos. Nada se agrupa por revisor (la fuga de calibración venía de agrupar notas **dadas**; aquí solo hay notas **recibidas**).
- Entre rangos: cada cifra es de una review; cambiar el rango solo cambia columnas y qué dos reviews comparan los KPIs. No hay medias combinadas que restar.
- Entre lecturas: en `CLOSED` no cambian respuestas (solo Open), participantes ni preguntas (solo Draft); no hay reapertura. Salvedad: `saveAnswer`/`submitAssignment` comprueban Open antes de escribir, así que una petición en vuelo al cerrar puede escribir segundos después (Q15). Nombres de personas y equipos se leen al vuelo (solo etiquetas).
- Filtro de equipo (`All teams` menos equipos visibles): puede aislar la media de un equipo oculto por tener < 3 elegibles. Los no elegibles no entran en ninguna cifra peer (media, evidencia, gap), así que el resto son elegibles que HR (y el manager en los suyos) ya ve uno a uno en la tabla y `View answers`. Sin supresión complementaria, como en block3.
- Completion cuenta a todos, también no elegibles: restar podría aproximar la de un equipo oculto (solo se envían porcentajes). Sin riesgo relevante: cuenta evaluaciones **recibidas**, sin autor, y quien puede restar ya ve por persona `Self` y las peer enviadas (0 a 3) en FV-5.
- Competencias: la elegibilidad es por persona; restar competencias no revela más que `View answers` por pregunta.
- Entre reviews: el cambio de la media de un equipo puede reflejar quién entra o sale; informa sobre un **evaluado** ya visible por review, no sobre un autor.
- Temas: dos selecciones pueden dar temas distintos (también por azar del LLM); sin recuentos no hay resta. La tendencia puede insinuar que en la otra review el tema era escaso, sin decir sobre quién.
- Límite aceptado: una media 5,0 o 1,0 de un equipo dice que todas las respuestas recibidas fueron 5 o 1; ya se ve por persona en `View answers`. Si se retira ese detalle, hay que añadir supresión complementaria aquí (Q9).
- Resolvers: `assertNoPeerAuthorLeak(result.value)`; logs sin nombres, comentarios, títulos ni ids de persona.

## Firmas (`insight/domain/services/`)

```ts
// selectCrossPeriodReviews.ts (puro; recibe reviews CLOSED ya filtradas por alcance y equipo)
(reviews: readonly Review[], range: CrossPeriodRange, now: IsoDateTime) => readonly Review[];
// loadCrossPeriodContext.ts (permiso, alcance, equipo, rango; carga datos y preguntas)
interface CrossPeriodDependencies { reviews: InsightReviewRepository; participants: ParticipantListReader;
  data: InsightDataReader; teams: TeamNameReader; clock: Clock }
type CrossPeriodInput = CrossPeriodFilter & { viewer: InsightViewer };
(input: CrossPeriodInput, deps: CrossPeriodDependencies, options?: { latest: number }) => Promise<Result<{
  slices: readonly PeriodSlice[]; teams: readonly FilterOptionView[]; teamNames: ReadonlyMap<string, string> }>>;
// aggregateAcrossReviews.ts (puro; `slices` de antigua a reciente)
(input: { slices; teamNames; teamId?: string })
  => Pick<CrossPeriodInsightsView, 'reviews' | 'kpis' | 'competencies' | 'evidenceByReview' | 'teams'>;
// getCrossPeriodInsights.ts
(input: CrossPeriodInput, deps: CrossPeriodDependencies) => Promise<Result<CrossPeriodInsightsView>>;
// classifyThemeTrends.ts (puro; `sent` = comentarios enviados por reviewId)
(input: { drafts: readonly ThemeDraft[]; refs: ReadonlyMap<string, { reviewId: string; revieweeId: string }>;
  previousId: string; latestId: string; sent: ReadonlyMap<string, number> }) => readonly CrossPeriodThemeView[];
// getCrossPeriodThemes.ts (usa `latest: 2`)
(input: CrossPeriodInput, deps: CrossPeriodDependencies & { names: ParticipantNameReader; detect: DetectThemes })
  => Promise<Result<CrossPeriodThemesView>>;
```

Frontend (`ports/CrossPeriodInsightsApi.ts`): `interface CrossPeriodInsightsApi` con `getCrossPeriodInsights(r: GetCrossPeriodInsightsRequest): Promise<Result<GetCrossPeriodInsightsResponse>>` y `getCrossPeriodThemes(r: GetCrossPeriodThemesRequest): Promise<Result<GetCrossPeriodThemesResponse>>`. Página: `CrossPeriodInsightsPage(props: { api: CrossPeriodInsightsApi })`.

## Tareas (W15 D y U en paralelo; W16 después). Backend relativo a `src/`, frontend a `static/frontend/src/`

| Tarea | Ficheros que posee | Valida |
|---|---|---|
| W15 D | `insight/domain/services/{selectCrossPeriodReviews,loadCrossPeriodContext,aggregateAcrossReviews,getCrossPeriodInsights,classifyThemeTrends,getCrossPeriodThemes}.ts`, `…/__tests__/crossPeriod*.test.ts`, `…/__fixtures__/crossPeriodFakes.ts`. Para no duplicar reglas: exporta `cellOf` (`buildThemesAndHeatmap.ts`) y `directionOf` (`aggregateReview.ts`) y extrae allí la media de gaps a `calculateScores.ts` | `npx jest src/insight/domain` |
| W15 U | `ports/CrossPeriodInsightsApi.ts`, `pages/CrossPeriodInsightsPage.tsx`, `features/crossPeriod/**` (importa sin editar `features/insights/components`) | eslint + typecheck del frontend |
| W16 R | `insight/resolvers/{getCrossPeriodInsights,getCrossPeriodThemes,crossPeriodDependencies}.ts`, `insight/resolvers/__tests__/crossPeriodEntryPoints.test.ts`, `app/resolvers.ts` | `npm test`, `forge lint` |
| W16 C | `adapters/forgeBridgeCrossPeriodApi.ts`, `app/{dependencies.ts,SectionContent.tsx,App.tsx}` | `npm run validate` |

- Dependencias (`crossPeriodDependencies.ts`, sin editar `dependencies.ts` ni crear adapter): `reviews`, `data`, `teams`, `names` de `insightReadDependencies`; `detect`; `clock` de `closeDependencies`; `participants: sqlParticipantRepository` (ya cumple `ParticipantListReader`).
- Resolvers: `functionKey` = nombre, `guardInsightViewer` (incluye migraciones), `parsePayload(payload, ['range'], ['teamId'])` y comprobar `range` contra los dos valores; `logRejection`; `try/catch` con `logError`.
- `App.tsx`: quitar la excepción que evita abrir en `insights` (Q11). `SectionContent`: `insights` monta la página.
- UI: componentes y tokens ADS, tablas (sin librería de gráficos), `cssMap` en el mismo `.tsx`, componentes <= 100 líneas; no calcula nada. Rango por defecto `LAST_3_REVIEWS`. Temas: spinner sin texto al cargar; error u `hidden`, bloque oculto (como block3).

## Textos de UI (todos provisionales, Q10)

`Insights`; `Comparison across closed reviews`; `Last 3 reviews`, `Last 2 years`, `All teams`; KPIs `Average peer rating`, `Ratings with evidence`, `Completion`, `Self vs peers gap`; `vs. previous review`; `Peer rating by competency`; `Ratings with evidence by review`; `Teams over time`; `Themes over time`, `by Rovo`, `Rising`, `Stable`, `Declining`; sin dato `—`; sin reviews `No closed reviews yet`; `Aggregated data only. Groups under 3 people are hidden. No rankings.` (esta es del PNG 04). Cabeceras de tabla confirmadas el 2026-11-30: `Competency`, `Team`, `Review`, `Period`.

## Tests obligatorios

Solo `CLOSED`; ambos rangos y límite de 2 años; equipo antes del rango; selección y elegibles con 2 y 3 (celda, competencia, equipo, KPI, gap); no elegibles fuera de todo; cambio con una review, con dos y con `null`; competencia ausente o con otras mayúsculas; equipo sin nombre; manager limitado en cada review y participante `FORBIDDEN`; `findPeerAuthorLeak` y ningún accountId, nombre o `personKey` en respuestas ni logs; cupo y reparto de comentarios; nombres incompletos sin llamada al LLM; tema con 2 evaluados por review fuera; tres tendencias y bordes de 10 puntos; `range` inválido.

## Resuelto (2026-11-30, D-18): el usuario aceptó las quince propuestas

| # | Pregunta | Propuesta |
|---|---|---|
| Q1 | Fórmulas de nota media, evidencia, completion y gap | Las de D-15, por review; media sobre respuestas, no sobre personas |
| Q2 | «Periodo anterior» y qué muestra el KPI | Última review mostrada frente a la inmediatamente anterior; diferencia absoluta (puntos en %) |
| Q3 | ¿El gap exige 3 gaps? (hoy la review no) | Sí; puede salir `—` aquí y valor en la review |
| Q4 | «Últimos 2 años»; periodos solapados o revisiones intermedias (`check-in`) | Por `periodTo`; cada review cerrada es un periodo |
| Q5 | Competencias renombradas entre reviews | Unir por nombre; sin equivalencias |
| Q6 | Origen de los temas históricos | Recalcular en cada visita (D-16), sin tabla nueva |
| Q7 | Temas «a lo largo del tiempo»: ¿todo el rango o las dos últimas? | Las dos últimas (límite de 25 s) |
| Q8 | Umbral de tendencia | ±10 puntos de peso relativo |
| Q9 | ¿Aceptar resta por equipo y medias extremas sin supresión extra? | Sí, mientras exista `View answers` |
| Q10 | Textos en inglés | Los de arriba |
| Q11 | ¿La app vuelve a abrir en `Insights`? | Sí |
| Q12 | Manager sin resolver (D-04): no comprobable en el site | Solo backend y tests, como en FV-5 |
| Q13 | Registrar esto en `docs/DECISIONS.md` (TODO(FV-9) en los tipos) | Como D-18 (el arquitecto no edita ese fichero) |
| Q14 | Un HR que no pertenece a un equipo no ve su nombre: sin fila ni opción | Aceptar, como en FV-5; en la demo, HR miembro de los equipos |
| Q15 | Escritura en vuelo al cerrar (ya existe desde FV-5) | Aceptar en el MVP; no tocar `answer` en este slice |
