# Bloque 06 "Insights de una review" y "Insights generales" (plan de contrato)

Fuente: Confluence "Propuestas de mejora" bloque 06 (y 10 para colores). Decisiones del usuario 2026-12-04 incluidas.
Alcance: la pestaña Insights de una review (Draft / Open / Closed) y la página Insights entre periodos.
Reglas que no cambian: cálculos en backend; sin accountId/personKey de peers (D-03); mínimos de 3; resolvers sin excepciones; sin `any`; cssMap en el mismo .tsx; UI en inglés.

## 0. Fase 0 (la haces tú antes de lanzar a los agentes)

Ningún agente toca estos ficheros.

1. `src/shared/types/insights.ts` y `src/shared/types/crossPeriod.ts`: cambios de la sección 1.
2. `src/insight/domain/entities.ts`: re-exportar los tipos nuevos (`RelativeHeatBand`, `RelativeHeatCellView`, `CompetencyPairView`, `HiddenPeopleView`) y añadir a `PeriodSlice` el campo `readonly scopePersonIds: readonly string[]` (accountIds en alcance del visor ANTES del filtro de equipo; solo backend).
3. `static/frontend/package.json` (+ lock): `recharts`, `@atlaskit/empty-state`, y `@atlaskit/visually-hidden` si la MCP de ADS lo confirma. Instalar solo en `static/frontend`.
4. `docs/DECISIONS.md`: nota fechada 2026-12-04 que (a) sustituye la regla de señal de D-13 y las bandas de D-15 para el heatmap por el esquema relativo de la sección 2; (b) mantiene `LOW_EVIDENCE` (ver DUDA 1); (c) registra que `Review rules` (D-11) no afirma nada que cambie (los mínimos de 3 siguen).
5. Commit de `static/frontend/src/assets/fairview-empty-review.svg` (está sin seguir en git).
Hasta que los agentes terminen, `typecheck` estará en rojo: los campos de `ProjectRowView.overall/cells` y `TeamTrendRowView.cells` cambian de tipo a propósito. `HeatBand` y `HeatCellView` antiguos se borran al final (fase 3).

## 1. Cambios de DTOs (exactos)

### `src/shared/types/insights.ts`

```ts
/** Delta of a cell against the review average of the same competency (block 06). */
export type RelativeHeatBand = 'CLEARLY_LOWER' | 'SLIGHTLY_LOWER' | 'SIMILAR_OR_HIGHER';

export interface RelativeHeatCellView {
  /** Mean of the group (project or team), one decimal. */
  readonly value: number;
  /** value minus the review (or period) mean of the same column, one decimal. */
  readonly delta: number;
  readonly band: RelativeHeatBand;
}

export interface HiddenPeopleView {
  /** Selected users whose peer data is hidden (peersHidden). Always >= 1 when present. */
  readonly count: number;
  /** `1 user hidden: fewer than 3 peer answers` / `N users hidden: fewer than 3 peer answers`. */
  readonly text: string;
}

export interface CompetencyPairView {
  readonly questionId: string;
  /** Current question title, same as HeatmapColumnView.title. */
  readonly title: string;
  /** Mean of submitted self answers of the selection. Null if none. */
  readonly selfAverage: number | null;
  /** Null when fewer than 3 selected users have visible peer data. */
  readonly peersAverage: number | null;
}
```

Cambios en tipos existentes:
- `GapKpiView`: añadir `readonly reading: string | null;` (frase con el número, p. ej. `Peers rate 1.2 points lower than self-reviews`; null si `value` es null).
- `RatingDistributionView`: sin cambios. Nuevo campo en `ReviewInsightsView`: `readonly hiddenPeople?: HiddenPeopleView;` (presente si `!aggregatesHidden` y count >= 1; la distribución puede faltar y la nota seguir).
- `ReviewInsightsView`: añadir `readonly competencies?: readonly CompetencyPairView[];` (presente si `!aggregatesHidden`; orden de pregunta).
- `HeatmapColumnView`: añadir `readonly reviewAverage: number | null;` (media de la review en esa competencia; null si < 3 usuarios elegibles en el alcance).
- `ProjectHeatmapView`: añadir `readonly reviewAverage: number | null;` (Overall de la review).
- `ProjectRowView`: `overall: RelativeHeatCellView | null; cells: readonly (RelativeHeatCellView | null)[];` (signal sin cambio de forma).
- `ContextSignalKind` y `ContextSignalView`: sin cambio.
- Fase 3: borrar `HeatBand` y `HeatCellView` si nada los usa.

### `src/shared/types/crossPeriod.ts`

- `TeamTrendRowView.cells: readonly (RelativeHeatCellView | null)[]` (importar de `./insights`; quitar `HeatCellView`).
- `CrossPeriodInsightsView`: añadir `readonly notEnoughReviews: boolean;` (true si hay menos de 2 reviews cerradas con respuestas en el alcance del visor, contadas ANTES del rango; con true, `reviews`, `competencies`, `evidenceByReview` y `teams` van vacíos y no hay `kpis`).
- `PeriodKpiView`, `CrossPeriodThemeView`, `ThemeTrend`: sin cambios (la tendencia UP/STABLE/DOWN ya existe en `classifyThemeTrends`).

Sin DTO nuevo con accountId, personKey, assignmentId ni autores. Los recuentos nuevos (hiddenPeople.count) ya se deducen de `peersHidden` por fila que hoy viaja en `people`.

## 2. Reglas de cálculo

Todas en `src/insight/domain/services/`. Un solo sitio para las bandas: `relativeHeat.ts`.

R1. Redondeo: medias a un decimal con `averageOf`; delta con `differenceOf` (décimas enteras, sin ruido de coma flotante). La banda se decide sobre el delta ya redondeado, para que lo mostrado y la banda no discrepen.
R2. Bandas sobre el delta redondeado (décimas): `<= -0.5` CLEARLY_LOWER; `> -0.5 y <= -0.2` SLIGHTLY_LOWER; `> -0.2` SIMILAR_OR_HIGHER. (Particion cerrada: -0.5 es Clearly, -0.2 es Slightly.)
R3. Referencia por competencia (review): media de todas las respuestas peer de los usuarios con peerEligible del ALCANCE del visor (HR: toda la review; manager: sus reportes), sin aplicar los filtros de equipo/proyecto. Es null si hay menos de 3 usuarios elegibles; entonces todas las celdas son null. Overall usa la media global de esas mismas respuestas. Se usa el alcance y no "toda la review" a secas para no filtrar datos de fuera del alcance del manager.
R4. Celda de proyecto: se mantiene el mínimo de 3 miembros en la fila y 3 miembros elegibles para tener celdas y señal (D-03, igual que hoy). Celda = media de las respuestas peer de los elegibles del proyecto en esa pregunta; delta = celda - referencia de la columna. Overall igual.
R5. Señal: `POSSIBLE_CONTEXT_ISSUE` solo si `overall.band === 'CLEARLY_LOWER'`. Sustituye la regla "más de la mitad con media < 3". `LOW_EVIDENCE` se conserva con la fórmula actual (menos del 50 % de respuestas con evidencia, `evidencePercentage`) y solo sale si no hay contexto; si no, `NONE`. Ver DUDA 1.
R6. `generatePersonSummary` usa `buildHeatmap` con los proyectos del usuario: debe recibir la referencia de TODA la review (`data` completo). Así el `Context` del resumen sigue el nuevo criterio. No cambia el prompt ni D-19.
R7. Mapa de equipos (cruzado): por review (columna), celda de equipo = media peer de los usuarios elegibles del equipo (mínimo 3 elegibles, como hoy) menos la media peer de TODOS los elegibles del alcance de esa review (`scopePersonIds`, sin filtro de equipo; mínimo 3). "Media del periodo" = la de esa review; nunca se mezclan reviews (D-18).
R8. Frase del KPI de brecha: `value` es self menos peers. SELF_HIGHER: `Peers rate {abs} points lower than self-reviews` (abs a un decimal; `point` si abs = 1.0). PEERS_HIGHER y EQUAL: ver DUDA 2. Null si `value` null. El resto de KPIs de la review no llevan frase (DUDA 2).
R9. `hiddenPeople`: count = usuarios de la selección con `peersHidden`; text singular/plural: `1 user hidden: fewer than 3 peer answers`, `N users hidden: fewer than 3 peer answers` (el plural es derivado, DUDA 2). Solo si `!aggregatesHidden`.
R10. `competencies` (self vs peers): por pregunta (orden de pregunta, título actual). `selfAverage` = media de las respuestas SELF enviadas de la selección (hay >= 3 personas seleccionadas); `peersAverage` = media de peers de los elegibles de la selección, null si hay menos de 3 elegibles.
R11. Cruzado, "solo reviews cerradas con respuestas": una review entra si tiene al menos una asignación SUBMITTED no retirada (consulta única `IN (...) GROUP BY review_id`, sin una consulta por review). Se aplica ANTES de seleccionar el rango (así "últimas 3" son 3 con respuestas). Es global por review, no por alcance del visor (DUDA 3).
R12. `notEnoughReviews` = reviews elegibles (cerradas, con respuestas, con gente en el alcance, filtro de equipo aplicado) < 2, antes del rango. Con true, el backend devuelve vistas vacías (R en sección 1).
R13. Tendencia de temas: ya existe (`classifyThemeTrends`, ±10 puntos, dos últimas reviews). No se toca.
R14. Distribución, calibración, filtros, KPIs de completitud/evidencia y umbrales 3/3: sin cambios.

## 3. Tests de dominio obligatorios (AGENTS.md sección 7: uno por regla nueva)

backend-review (`src/insight/domain/services/__tests__/`):
- `relativeHeat.test.ts` (nuevo): fronteras -0.5 (CLEARLY), -0.49 y -0.2 (SLIGHTLY), -0.19 (SIMILAR), delta positivo y 0; delta calculado sobre valores redondeados (p. ej. 3.04 y 3.55); referencia null => celda null.
- `heatmapThemesCalibration.test.ts` (modificar): referencia = alcance sin filtros; celda y overall con delta; `POSSIBLE_CONTEXT_ISSUE` solo con overall CLEARLY_LOWER (y no sale si solo una competencia lo está); `LOW_EVIDENCE` solo sin contexto; fila con < 3 elegibles => sin celdas ni señal; referencia con < 3 elegibles => todo null; un manager no usa datos fuera de su alcance en la referencia; la salida no contiene accountId.
- `insightViews.test.ts` (modificar): `reading` de brecha (SELF_HIGHER, singular/plural, null sin valor); `hiddenPeople` (0 => ausente, 1, 2; ausente con aggregatesHidden); `competencies` (self con peers ocultos => peersAverage null, títulos nuevos tras renombrar); JSON de la vista sin `accountId`.
- Test de `generatePersonSummary` existente (`closeAndSummaries.test.ts`): actualizar el caso de señales al criterio relativo.

backend-cross:
- `crossPeriodInsights.test.ts` (modificar): celda de equipo relativa a la media de esa review (no de otra); referencia sin filtro de equipo; equipo con < 3 elegibles => null; review sin asignaciones enviadas excluida (caso "Test 2": no aparece ni afecta a `change` de completitud); `LAST_3_REVIEWS` se calcula tras excluir vacías; `notEnoughReviews` con 0, 1 y 2 reviews; con true no hay kpis ni filas; la consulta de presencia se hace una sola vez para N reviews (fake que cuenta llamadas).
- Test de infraestructura del nuevo lector SQL (`infrastructure/__tests__/sqlSubmissionPresenceReader.test.ts`): una query con `IN` y `GROUP BY`, lista vacía sin query.

## 4. Textos de UI literales (del bloque; inglés)

Draft empty state (EmptyState de Atlaskit, ilustración `fairview-empty-review.svg` centrada):
- Título: `Fair reviews start with real work`
- Texto: `Launch this review and Fairview turns self-reviews, peer reviews and evidence from the Teamwork Graph into insights you can trust. No rankings, no guesswork.`
- Botón primario: `Launch review` (el actual `LaunchReviewButton`).

Open/Closed:
- `Ratings by user` (antes `Ratings by person`; también el `label` accesible de la tabla y la cabecera de columna `Person` => `User`). Los tipos y campos mantienen sus nombres.
- `Projects and clients` (sin cambio de título).
- KPI de brecha: la frase que llega en `selfPeersGap.reading`, p. ej. `Peers rate 1.2 points lower than self-reviews`.
- Distribución: `hiddenPeople.text`, p. ej. `1 user hidden: fewer than 3 peer answers`.
- Heatmap: bandas `Clearly lower`, `Slightly lower`, `Similar or higher` (leyenda y tooltip de celda); señal `Possible context issue` con tooltip `Everyone on this project scored lower. It may be a project problem, not a people problem.`
- Leyenda de barras emparejadas: `Self`, `Peers`.
- Temas: `Generated by Rovo · may contain mistakes` en el bloque de Rovo (sustituye el Lozenge `by Rovo` de este bloque, ver DUDA 5).
- Ratings by user: búsqueda y ordenación por columna; el texto del campo de búsqueda: DUDA 4.

Insights generales:
- Empty state: `Insights across reviews appear after your second closed review.` (cuando `notEnoughReviews`; sustituye `No closed reviews yet`).
- Contenedores colapsables; flechas de tendencia de temas (UP/STABLE/DOWN) con texto accesible.
- Títulos de contenedores existentes (`Peer rating by competency`, `Ratings with evidence by review`, `Themes over time`, equipos): se mantienen; el título del mapa de equipos no está en el bloque (DUDA 4).

## 5. Reglas de frontend comunes

- Recharts solo para gráficos nuevos: barras emparejadas Self/Peers, líneas por competencia, barras de % evidencia. La distribución actual (`DistributionBar`) se mantiene en CSS y cambia solo su nota de ocultos.
- Colores: tokens ADS, nunca rojo ni verde en gráficos. Self `color.chart.orange.bold`, Peers `color.chart.teal.bold`, Rovo `color.chart.purple.bold` (ya hay precedente en `features/myReviews/components/RatingBar.tsx`). Heatmap: Clearly lower = teal fuerte, Slightly lower = teal suave, Similar or higher = gris neutro; los nombres exactos de token salen de `ads_search_tokens`, no se adivinan. Recharts recibe `token('...')` como string en `fill`/`stroke` (`var(--ds-...)`); comprobar en el navegador que el atributo SVG lo resuelve; si no, aplicarlo a través de `style` solo dentro del wrapper del gráfico (DUDA 6).
- Accesibilidad: cada gráfico lleva `role="img"` con `aria-label` y una tabla equivalente solo para lectores de pantalla; en el heatmap el color nunca es la única señal: se imprime el delta con signo y la banda va en texto/tooltip.
- Estado abierto/cerrado de cada contenedor recordado por contenedor (DUDA 7: dónde se guarda). Por defecto abiertos.
- Los componentes no leen storage directamente: hook `useRememberedToggle`.
- Sin cálculos: nada de medias, deltas, bandas o plurales en el frontend; solo se formatea el signo y los decimales (`formatSigned`, ya existe).
- Orden por columna en Ratings by user: ordenación del lado cliente por orden del visor, orden por defecto sigue siendo el alfabético del backend; no altera el paginador de `View answers` (DUDA 8: tensión con "No rankings").

## 6. Asignación de ficheros por agente (ninguno en dos agentes)

### backend-review (src/insight, vista de una review)
Crear:
- `src/insight/domain/services/relativeHeat.ts`: exporta `bandOfDelta(delta: number): RelativeHeatBand`, `referenceAverageOf(answers: readonly InsightAnswer[]): number | null`, `relativeCellOf(answers: readonly InsightAnswer[], reference: number | null): RelativeHeatCellView | null`. Primer entregable: backend-cross lo importa.
- `src/insight/domain/services/buildCompetencyPairs.ts` (R10) y `buildGapReading.ts` (R8, R9 si se prefiere separar).
- `src/insight/domain/services/__tests__/relativeHeat.test.ts`
Modificar:
- `src/insight/domain/services/buildThemesAndHeatmap.ts` (buildHeatmap con `reference: ReviewInsightData`, R3-R5; borrar `cellOf` y `bandOf` antiguos; `buildThemes` intacto)
- `src/insight/domain/services/aggregateReview.ts` (gap `reading`, `hiddenPeople`)
- `src/insight/domain/services/getInsights.ts` (pasa `reference: data`, añade `competencies`)
- `src/insight/domain/services/generatePersonSummary.ts` (R6)
- `src/insight/domain/services/__tests__/heatmapThemesCalibration.test.ts`, `insightViews.test.ts`, `closeAndSummaries.test.ts`
- `src/insight/domain/services/__fixtures__/insightFakes.ts`
Resolvers: ninguno cambia (misma ruta `getInsights`, mismo permiso en `guardInsightViewer`).

### backend-cross (src/insight, entre periodos)
Crear:
- `src/insight/infrastructure/sqlSubmissionPresenceReader.ts` y `infrastructure/__tests__/sqlSubmissionPresenceReader.test.ts`
Modificar:
- `src/insight/domain/ports.ts`: nuevo puerto
  ```ts
  export interface SubmissionPresenceReader {
    /** Review ids with at least one non-removed SUBMITTED assignment. One query for all ids. */
    listReviewIdsWithSubmissions(reviewIds: readonly string[]): Promise<ReadonlySet<string>>;
  }
  ```
- `src/insight/domain/services/loadCrossPeriodContext.ts` (añade `presence: SubmissionPresenceReader` a `CrossPeriodDependencies`, R11, R12, `scopePersonIds` en cada slice, `notEnoughReviews` en el contexto)
- `src/insight/domain/services/aggregateAcrossReviews.ts` (R7; deja de importar `cellOf`)
- `src/insight/domain/services/getCrossPeriodInsights.ts` (propaga `notEnoughReviews`)
- `src/insight/domain/services/getCrossPeriodThemes.ts` (solo si el nuevo contexto lo exige)
- `src/insight/resolvers/crossPeriodDependencies.ts` (cablea el lector SQL)
- `src/insight/domain/services/__tests__/crossPeriodInsights.test.ts`, `crossPeriodThemes.test.ts`
- `src/insight/domain/services/__fixtures__/crossPeriodFakes.ts`
- `src/insight/resolvers/__tests__/crossPeriodEntryPoints.test.ts` si el cableado lo rompe

Dependencia única entre backends: backend-cross importa `relativeHeat.ts` de backend-review. Ambos pueden empezar con la firma de arriba; si backend-cross termina antes, espera ese fichero para el typecheck. `ports.ts` solo lo toca backend-cross (el puerto es nuevo y separado para que `insightFakes.ts` no se rompa).

### frontend-review (static/frontend/src: pestaña de una review)
Paso 1, kit compartido (entregar primero; frontend-cross lo consume):
- `components/CollapsibleCard.tsx`: props `{ title: string; storageKey: string; aside?: ReactNode; defaultOpen?: boolean; children: ReactNode }`
- `hooks/useRememberedToggle.ts`: `(key: string, initial: boolean) => readonly [boolean, (open: boolean) => void]`
- `components/RelativeHeatCell.tsx`: props `{ cell: RelativeHeatCellView | null }` (imprime delta con signo, banda en tooltip y texto accesible; estilos con cssMap en el mismo fichero)
- `components/chartTokens.ts`: `chartColors = { self, peers, rovo, grid }` con `token(...)`
- `components/ChartLegend.tsx`: props `{ items: readonly { label: string; color: string }[] }`
Paso 2, la pestaña:
- `features/insights/components/SectionCard.tsx` (prop opcional `collapseKey`, aditiva: la usan también los componentes de cross sin cambios)
- `InsightKpis.tsx`, `KpiCard.tsx` (frase de lectura), `RatingsByPerson.tsx` (título, cabecera `User`, búsqueda, orden) + nuevo `hooks/useRatingsTable.ts`, `PersonRatingRow.tsx` (solo si hace falta), `RatingDistribution.tsx`, `DistributionBar.tsx` (nota de ocultos), nuevo `CompetencyPairsChart.tsx` (barras emparejadas), `ProjectHeatmap.tsx`, `HeatCell.tsx` (se elimina; sustituido por `RelativeHeatCell`), `ContextSignal.tsx` (tooltip), `RecurringThemes.tsx`, `ThemeRow.tsx` (icono de tono y bloque de IA), `InsightsContent.tsx`, `InsightsOverview.tsx` si hace falta, `utils/format.ts`
- `features/reviewDetail/components/DraftInsights.tsx` (empty state; es el único fichero de `reviewDetail` que se toca). Importa el SVG con `import illustration from '../../../assets/fairview-empty-review.svg'`; comprobar `vite-env.d.ts`/CSP de imágenes (DUDA 6).
No toca: `ReviewDetail.tsx`, `ReviewsPage.tsx`, ni el resto de `features/reviewDetail/**`.

### frontend-cross (static/frontend/src: Insights generales)
- `features/crossPeriod/components/CrossPeriodContent.tsx` (empty state por `notEnoughReviews`, contenedores colapsables con `CollapsibleCard`)
- `CompetencyTrend.tsx` (líneas, Recharts), `EvidenceTrend.tsx` (barras), `TeamTrend.tsx` (usa `RelativeHeatCell`), `ThemesOverTime.tsx` y `TrendThemeRow.tsx` (flechas y estilo de IA), `CrossPeriodKpis.tsx` (solo si el cambio de completitud lo pide)
- `features/crossPeriod/utils/format.ts`, `hooks/useCrossPeriodInsights.ts` (solo si hace falta)
- `pages/CrossPeriodInsightsPage.tsx` (no pertenece al agente anterior ni a `ReviewsPage.tsx`)
Consume sin modificar: `SectionCard`, `KpiCard`, `KpiRow`, `FilterSelect` de `features/insights/components`.

Comprobación cruzada de solapes: cada fichero aparece en un único agente; los de `shared/types`, `entities.ts`, `package.json` y `docs/DECISIONS.md` son de la fase 0.

## 7. Orden

1. Fase 0 (tú). 2. En paralelo: backend-review, backend-cross, frontend-review (paso 1 primero), frontend-cross (empieza contra el contrato; typecheck cuando frontend-review entregue el kit). 3. Limpieza: borrar `HeatBand`/`HeatCellView`, `npm run validate`, `forge lint`. 4. `reviewer` y `security` sobre el mismo diff. 5. Comprobar en el navegador contra los PNG de `docs/wireframes/` y el bloque 06 (Recharts y colores no los detecta `typecheck`).

## 8. Riesgos de anonimato y permisos

- Ningún resolver nuevo; los campos viajan en `getInsights` y `getCrossPeriodInsights`, con los mismos `guardInsightViewer`/permisos. El rol se sigue comprobando en backend.
- Delta = media del grupo menos media de referencia: ambas son agregados de >= 3 usuarios; la resta ya está aceptada (D-18). Caso límite: si el grupo es todo el alcance, delta = 0 y no revela nada. No se envía el recuento de usuarios elegibles.
- La referencia usa el alcance del visor, no la review entera: un manager no recibe información de personas fuera de su equipo.
- `hiddenPeople.count` y `notEnoughReviews` solo cuentan lo que ya se deduce de `peersHidden`/reviews visibles.
- Cruzado: no se mezclan reviews; no hay recuentos de personas ni de comentarios por review.
- Test de no-fuga: serializar `ReviewInsightsView` y `CrossPeriodInsightsView` y comprobar que no contienen ningún accountId de las fixtures.
- Orden y búsqueda en Ratings by user ocurren en el cliente sobre filas ya autorizadas; no añaden datos.

## 9. DUDAS (no resueltas con las fuentes; no se han inventado)

1. `LOW_EVIDENCE`: el bloque y la decisión del 2026-12-04 solo redefinen `POSSIBLE_CONTEXT_ISSUE`. Propuesta: mantener `LOW_EVIDENCE` como está (D-13, menos del 50 % con evidencia), sin precedencia sobre el contexto. Alternativa: retirarlo. Confirmar.
2. Frases de lectura: solo hay una de ejemplo (brecha, `Peers rate 1.2 points lower than self-reviews`). Faltan: variantes PEERS_HIGHER/EQUAL (propuesta `Peers rate {n} points higher than self-reviews` / `Peers rate the same as self-reviews`), singular `1.0 point`, plural `N users hidden: ...`, y frase para los otros 3 KPIs (completitud, evidencia, peer reviews submitted). Confluence no las da.
3. Reviews "con respuestas" en cruzado: propuesta = al menos una asignación SUBMITTED en la review (global, no por alcance). Si se quiere por alcance del visor, hay que cargar datos de todas las cerradas antes del rango (coste).
4. Textos no dados por el bloque: campo de búsqueda de Ratings by user, título del mapa de equipos, textos accesibles de gráficos/flechas, leyenda del heatmap más allá de los nombres de banda. Hay que pedirlos o copiarlos de la Definición.
5. "Bloque de Rovo con estilo de IA": entendido como el de Recurring themes y el de Themes over time; si debe afectar también a `Summary by Rovo` de la página de respuestas, queda fuera de esta tanda. Confirmar si ADS ofrece un componente de IA (`ads_search_components`); no se asume.
6. Recharts + `var(--ds-...)` en atributos SVG, y que el CSP de Forge deje cargar el SVG importado por Vite (puede inlinar como data URI). Verificar en el navegador antes de dar por bueno.
7. Persistencia del estado abierto/cerrado: propuesta `localStorage` por clave dentro del iframe (por navegador, no por usuario ni sincronizado). Alternativa: tabla Forge SQL por usuario (más trabajo, otra migración). Confirmar.
8. "Ordenación por columna" en Ratings by user choca con "No rankings" de la propia UI. Se implementa por petición del bloque; el orden por defecto sigue siendo alfabético y no cambia el paginador.
9. El tooltip dice "Everyone on this project scored lower", pero la regla usa la media del Overall (Clearly lower), no que todos puntúen menos. Texto literal del bloque; el usuario decide si se mantiene.
10. `Test 2 con 0 %`: la caída de `change` de completitud depende de excluir la review sin respuestas; se cubre con test, no hay más datos de la Confluence.
