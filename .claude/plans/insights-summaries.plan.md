# Plan: frases resumen en Insights (entre reviews y de una review)

Fecha: 2026-12-10. Autor: architect. Estado: propuesta, sin implementar. No hay slice activo asociado: es una mejora sobre FV-9 (D-18) y FV-5 (D-15/D-16). Ningún texto de UI de este plan está aprobado salvo los que se citan como ya existentes.

Fuentes leídas: AGENTS.md, CLAUDE.md, docs/DECISIONS.md (D-03, D-07 punto 15, D-08, D-11, D-18), docs/ARCHITECTURE.md, wireframes v2 `06-insights-across-reviews.png` y `06-review-insights-closed.png`, y el código de temas (`getCrossPeriodThemes.ts`, `findOrGenerateReviewThemes.ts`, `sqlCrossPeriodThemeRepository.ts`, `forgeLlmInsightsGateway.ts`, `guardrailRovoOutput.ts`, `detectThemes.ts`, front de crossPeriod e insights).

Confluence: este agente no tiene acceso. Pendiente de contrastar por quien lo lanzó: Propuestas de mejora, bloque 06 (¿las frases del wireframe v2 son texto generado por IA o estático?) y la regla «La IA nunca puntúa» de la Definición.

## 1. Alcance

Cubre:
- A. Entre reviews: una frase bajo cada una de las 4 KPI, una bajo `Ratings by competency over time` y una bajo `Ratings with evidence` (6 frases, generadas por el LLM y guardadas).
- B. Entre reviews: el cambio por competencia junto al valor (`3.0 ↑ 0.1`). Número calculado en backend, sin LLM.
- C. Una review: una frase bajo `Self vs peers by competency`, solo en review `CLOSED`.

Fuera (y por qué):
- KPI de una review: el wireframe ya trae sus frases como texto de hecho (`23 of 23 reviews submitted on time.`, `Peers rate 0.8 points lower than self-reviews.`); hoy salen de `detail` y `buildGapReading` y no cambian. La variante `than in Q3 2026` y el `+11 pts` exigen la review anterior, que `ReviewInsightsView` no lleva: TODO, aparte.
- `Peer rating distribution`, `Projects and clients`, `Teams over time`: no tienen frase en los wireframes. Ver pregunta P5.
- La frase de `Recurring themes in comments` del wireframe de review (`Lower ratings concentrate on Legal Team work...`) usa comentarios: fuera.
- Reviews `OPEN`: no hay frases (D-03: comparar dos lecturas de una Open puede atribuir respuestas; los números cambian a cada respuesta y la caché crecería sin tope).

## 2. Decisiones abiertas que afectan

Ninguna D-xx abierta bloquea (D-08 está «parcial»: sus prompts definitivos siguen pendientes, `TODO(D-08)` ya existe en `forgeLlmInsightsGateway.ts`; estos prompts nuevos llevan el mismo TODO). Hay puntos de texto/UX que necesitan aprobación del usuario (secciones 11 y 12) antes de la UI; el backend puede avanzar.

## 3. Diseño

### 3.1 Qué recibe el LLM (D-03)
Solo cifras agregadas que el viewer ya ve en pantalla, calculadas en backend a partir del DTO ya construido (`getCrossPeriodInsights` / `getInsights`), nunca de filas:
- etiquetas de periodo (`Q2 2026`), nombres de competencia (títulos de pregunta, ya visibles), medias, cambios, porcentajes, rachas.
- Sin personas, nombres, comentarios, ids, `reviewId`, `teamId`, nombres de equipo (el heatmap de equipos queda fuera, así que no se envían).
- Una serie con algún valor `null` (oculto por <3 personas) se omite entera: el LLM no sabe que existe. Sin 2 reviews con valor no hay frase para esa clave.
- El backend decide dirección y racha; el LLM solo las redacta. No calcula.

Hechos por serie (`TrendSeriesFact`): `periods`, `values`, `change` (última menos anterior), `changeSinceFirst` (para `19 points more than in Q2`), `direction` (`UP|DOWN|FLAT|MIXED`), `streak` (reviews seguidas en esa dirección). Competencias: `{ total, up, down: string[], flat }`. Brecha: lo que cuenta es si `|gap|` se acorta (`closing: boolean`), porque `+0.8` con flecha abajo es «más cerca».

La IA no puntúa ni ordena: describe tendencias de cifras agregadas. El prompt lo prohíbe y el guardrail lo comprueba (3.3).

### 3.2 Caché y generación
Se sigue el patrón de los temas, no la cola:
- Los temas se generan **síncronos en la primera visita**, en un resolver propio que el frontend lanza en paralelo (`useCrossPeriodInsights`/`useInsights`), con `withTimeout` 15 s del LLM (límite del resolver 25 s) y guardado en SQL. La cola `fairview-summaries` es solo para el resumen por persona al cerrar y corre sin usuario; aquí hace falta el alcance del viewer, así que no se usa cola.
- Una sola llamada LLM devuelve todas las frases de la pantalla (6 o 1) y se guarda como un JSON.
- **Clave** = sha256 de `{ kind, version, facts }` ordenado de forma estable. `version` = versión del prompt: al cambiar el prompt, las claves cambian solas. Como depende solo de las cifras, regenera solo si cambian cifras o filtros, y dos viewers con las mismas cifras comparten fila sin guardar quién es nadie.
- **Tabla nueva** `insight_sentences` (no se reutilizan las de temas: otra forma de clave y de contenido), migración `v016_create_insight_sentences_table`, DDL idempotente:
  `cache_key VARCHAR(64) PK, kind VARCHAR(16) NOT NULL, sentences TEXT NOT NULL, generated_at VARCHAR(40) NOT NULL`.
- **Escritura** `INSERT ... ON DUPLICATE KEY UPDATE cache_key = cache_key` (como temas); tras guardar, se relee para que una visita concurrente lea la primera.
- **Combinaciones**: rango (2) x equipo (N equipos) x estados de datos. Acotado en la práctica a pocas decenas de filas de <1 KB. Límite de crecimiento: tras cada guardado, `DELETE FROM insight_sentences WHERE generated_at < ?` con `?` = hoy menos 30 días (provisional). Una sentencia, sin consultas por elemento.
- **Invalidación**: ninguna explícita. Cerrar una review o `Remove sample data` cambian las cifras, luego la clave; las filas viejas caducan por el borrado. No se vacía la tabla en `Remove` (misma razón que en D-07 punto 14 con los temas). Una review `CLOSED` es inmutable, así que sus filas siguen válidas hasta el TTL.
- **Fallo del LLM / timeout / guardrail**: no se guarda nada; la siguiente visita reintenta. Riesgo aceptado: con el LLM caído cada visita espera hasta 15 s en una petición aparte que no bloquea la página. Mitigación posible si se ve en pruebas: marca de fallo de 5 min (no incluida).
- **Mientras carga o si falla**: no se pinta nada (ni spinner por frase, ni texto inventado). Los textos estáticos actuales (`Average rating per competency in each closed review...`, `GAP_DETAIL`) se quedan. Propuesta de respaldo determinista: **no** (la frase de hecho ya existe donde hace falta; un respaldo plantilla duplicaría reglas). Ver P2.

### 3.3 Guardrails
No se reutiliza `safeText`/`guardrailSummary` de `guardrailRovoOutput.ts`: su `FORBIDDEN_TEXT` prohíbe la palabra `rating`, que aquí es el vocabulario normal (`Peer ratings have gone up`). Fichero nuevo `guardrailInsightSentences.ts` (no se toca el existente):
1. JSON con **exactamente** las claves esperadas, todas `string`; objeto plano; sin valla de código (el gateway ya hace `stripFence`).
2. Cada frase no vacía, <= 160 caracteres, máximo 2 frases, NFC.
3. **Todo número del texto debe estar en el conjunto permitido** de los hechos (valores, cambios, conteos, dígitos de etiquetas de periodo y años). Palabras `one..ten` se normalizan a dígito y se comprueban igual. Esto evita cifras inventadas y que el LLM calcule.
4. Patrones prohibidos: URL, `Peer A/B/C` y `Reviewer A/B/C`, `rank*`, `best|worst|top|weakest|strongest performer`, `better|worse ... than others|everyone|the rest`, `/5` y `out of 5`, y juicios sobre personas (`underperform*`, `poor`, `excellent`, `blame`, `lazy`, `weak`) y palabras de persona (`employee`, `person`, `individual`, `he`, `she`).
5. (Endurecimiento opcional) Una palabra en mayúscula que no abre frase debe estar en el conjunto permitido (competencias, `Self`, `Peers`, `Rovo`, etiquetas de periodo). No se envía ningún nombre real, así que solo cubre alucinaciones.
6. Todo o nada: una frase inválida rechaza el conjunto, no se guarda y se reintenta en la siguiente visita. Se puede relajar a «descartar solo esa clave» tras probar con el LLM real; hoy se elige lo simple.
7. Los errores del LLM no se propagan (podrían citar el prompt), como `detectThemes`.

### 3.4 Cambio por competencia (B)
`CompetencyTrendRowView.change: number | null` = `differenceOf(values[n-1], values[n-2])` (última review menos la anterior, un decimal, misma regla que `kpiOf`); `null` si cualquiera es `null`. Frontend: flecha `↑`/`↓` y tamaño `toFixed(1)`; cero sin flecha (`0.0`, como el wireframe). Si la última review es `null`, no hay cambio aunque se pinte el último valor conocido.

## 4. Contratos

### 4.1 `src/shared/types/crossPeriod.ts` (añadir)
```ts
export interface CompetencyTrendRowView {
  readonly competency: string;
  readonly values: readonly (number | null)[];
  readonly selfValues: readonly (number | null)[];
  /** Latest minus previous review of `values`, one decimal. Null if either side has no value. */
  readonly change: number | null;
}

export type CrossPeriodSentenceKey =
  | 'peerAverage'
  | 'ratingsWithEvidence'
  | 'completion'
  | 'selfPeersGap'
  | 'competencies'
  | 'evidence';

/** Sentences written by the LLM about the numbers on screen. Never about people (D-03). */
export interface CrossPeriodSummariesView {
  /** True when there are fewer than 2 reviews with visible values: no sentence. */
  readonly hidden: boolean;
  /** Only keys that have a sentence. */
  readonly sentences: Readonly<Partial<Record<CrossPeriodSentenceKey, string>>>;
}

export type GetCrossPeriodSummariesRequest = CrossPeriodFilter;
export type GetCrossPeriodSummariesResponse = CrossPeriodSummariesView;
```
(`change` es un campo nuevo no opcional en una interfaz existente: lo construye solo `competencyRows` en `aggregateAcrossReviews.ts`; revisar fixtures de tests.)

### 4.2 `src/shared/types/insights.ts` (añadir)
```ts
export type ReviewSentenceKey = 'competencies';

export interface ReviewSummariesView {
  /** True for Open reviews and when the selection has fewer than 3 people. */
  readonly hidden: boolean;
  readonly sentences: Readonly<Partial<Record<ReviewSentenceKey, string>>>;
}

export interface GetReviewSummariesRequest extends InsightsFilter {
  readonly reviewId: string;
}
export type GetReviewSummariesResponse = ReviewSummariesView;
```
Si P5 añade la distribución: `ReviewSentenceKey = 'competencies' | 'distribution'`.

Ningún DTO lleva `accountId`, `personKey`, identificador de evaluador ni recuentos de personas o comentarios. `index.ts` ya re-exporta ambos ficheros (comprobar).

### 4.3 Puertos
`src/insight/domain/entities.ts` (tipos puros, no DTO de red):
```ts
export type TrendDirection = 'UP' | 'DOWN' | 'FLAT' | 'MIXED';

export interface TrendSeriesFact {
  readonly unit: 'RATING' | 'PERCENT' | 'GAP';
  readonly periods: readonly string[];
  readonly values: readonly number[];          // sin nulls: una serie con nulls no se envía
  readonly change: number;
  readonly changeSinceFirst: number;
  readonly direction: TrendDirection;
  readonly streak: number;
}

export interface AcrossReviewsFacts {
  readonly peerAverage?: TrendSeriesFact;
  readonly ratingsWithEvidence?: TrendSeriesFact;
  readonly completion?: TrendSeriesFact;
  readonly selfPeersGap?: TrendSeriesFact & { readonly closing: boolean };
  readonly competencies?: {
    readonly total: number;
    readonly up: number;
    readonly flat: number;
    readonly down: readonly string[];          // nombres de competencia
  };
}

export interface ReviewCompetencyFacts {
  readonly competencies: readonly { readonly name: string; readonly self: number; readonly peers: number; readonly gap: number }[];
  readonly biggestGap: string;                  // nombre
  readonly closestGap: string;                  // nombre
}

export type InsightSentenceInput =
  | { readonly kind: 'ACROSS_REVIEWS'; readonly facts: AcrossReviewsFacts }
  | { readonly kind: 'REVIEW'; readonly facts: ReviewCompetencyFacts };

export type InsightSentences = Readonly<Record<string, string>>;
```
`src/insight/domain/ports.ts` (añadir):
```ts
/** Written by the LLM from aggregated facts only. Never throws; Result with the sentences by key. */
export interface InsightSentenceWriter {
  /** Prompt version: part of the cache key, so changing the prompt regenerates. */
  readonly version: number;
  write(input: InsightSentenceInput): Promise<Result<InsightSentences>>;
}

export interface InsightSentenceKey {
  readonly kind: InsightSentenceInput['kind'];
  readonly version: number;
  readonly facts: AcrossReviewsFacts | ReviewCompetencyFacts;
}

export interface InsightSentenceRepository {
  findSentences(key: InsightSentenceKey): Promise<InsightSentences | null>;
  /** Insert, ignoring an existing row; then delete rows older than `keepAfter`. */
  saveSentences(
    key: InsightSentenceKey,
    sentences: InsightSentences,
    generatedAt: IsoDateTime,
    keepAfter: IsoDateTime,
  ): Promise<void>;
}
```
El hash (`node:crypto`) va en infraestructura, como en `sqlCrossPeriodThemeRepository.ts`; el dominio no lo importa.

`src/rovo/domain/ports.ts`: añadir a `RovoInsightsGateway`
```ts
/** Expected one JSON object with the keys of the kind. */
writeInsightSentences(input: InsightSentenceInput): Promise<unknown>;
```

## 5. Ficheros

Sin cambios de manifest: `llm: fairview-llm` ya existe y los resolvers ya lo usan (temas). Sin scopes nuevos. `forge lint` debe confirmarlo.

### Fase 0 (architect/serie, antes de paralelizar)
- `src/shared/types/crossPeriod.ts`, `src/shared/types/insights.ts` (4.1, 4.2).
- `src/insight/domain/entities.ts`, `src/insight/domain/ports.ts`, `src/rovo/domain/ports.ts` (4.3).

### Pista A — insight dominio + SQL + resolvers (domain-impl 1)
- `src/insight/domain/services/aggregateAcrossReviews.ts`: `change` en `competencyRows`.
- `src/insight/domain/services/buildTrendFacts.ts` (nuevo): serie -> `TrendSeriesFact | undefined` (null => undefined; dirección, racha, `changeSinceFirst`).
- `src/insight/domain/services/buildAcrossReviewsFacts.ts` (nuevo): `CrossPeriodInsightsView` -> `AcrossReviewsFacts`.
- `src/insight/domain/services/buildReviewCompetencyFacts.ts` (nuevo): `ReviewInsightsView` -> `ReviewCompetencyFacts | undefined` (>= 2 competencias con self y peers).
- `src/insight/domain/services/getCrossPeriodSummaries.ts` (nuevo): llama a `getCrossPeriodInsights`, construye hechos, `find` -> si no, `write` -> `save` -> relee.
- `src/insight/domain/services/getReviewSummaries.ts` (nuevo): llama a `getInsights`; `hidden` si no `CLOSED` o `aggregatesHidden`; mismo flujo.
- `src/insight/infrastructure/sqlInsightSentenceRepository.ts` (nuevo) y `storedSentenceJson.ts` (nuevo, validación de lectura: JSON de strings; algo inesperado = ausente).
- `src/shared/infrastructure/sql/schema.ts` y `migration.ts`: `CREATE_INSIGHT_SENTENCES_TABLE`, `v016`.
- `src/insight/resolvers/getCrossPeriodSummaries.ts`, `getReviewSummaries.ts` (nuevos): `guardInsightViewer`, `parseCrossPeriodFilter` / `parsePayload`, `assertNoPeerAuthorLeak`, `logRejection`, `Result`.
- `src/insight/resolvers/crossPeriodDependencies.ts` y `dependencies.ts`: composición (`sentenceWriter`, `sqlInsightSentenceRepository`, reloj).
- `src/app/resolvers.ts`: registrar `getCrossPeriodSummaries`, `getReviewSummaries`.

### Pista B — rovo (domain-impl 2, en paralelo con A tras la fase 0; no comparten ficheros)
- `src/rovo/domain/services/guardrailInsightSentences.ts` (nuevo).
- `src/rovo/domain/services/writeInsightSentences.ts` (nuevo): `withTimeout` 15 s, guardrail, errores sin propagar; implementa `InsightSentenceWriter` (con `version`).
- `src/rovo/infrastructure/forgeLlmInsightsGateway.ts`: método `writeInsightSentences` + dos prompts (sección 7). `SENTENCES_MAX_TOKENS = 600`.
- La composición `sentenceWriter` la hace la pista A en `dependencies.ts` importando de rovo (como ya hace con `detectThemes`); A y B solo se tocan por contrato.

### Pista C — frontend (ui-impl; empieza tras la fase 0 y con los resolvers registrados; no solapa con A/B)
- `static/frontend/src/ports/CrossPeriodInsightsApi.ts`, `ports/InsightsApi.ts`: `getCrossPeriodSummaries`, `getReviewSummaries`.
- `static/frontend/src/adapters/forgeBridgeCrossPeriodApi.ts`, `forgeBridgeInsightsApi.ts`: invocaciones.
- `features/crossPeriod/hooks/useCrossPeriodInsights.ts`: tercera petición `summaries` (aparte, como `themes`).
- `features/insights/hooks/useInsights.ts`: `summaries`.
- `static/frontend/src/components/SummarySentence.tsx` (nuevo, componente tonto con `cssMap` en el mismo fichero): `Text` pequeño `color.text.subtle` con `RovoSparkle`. Sin texto si no hay frase.
- `features/crossPeriod/components/CrossPeriodContent.tsx` (prop `summaries`), `CrossPeriodKpis.tsx` + `KpiTrendCard.tsx` (prop `summary`), `CompetencyTrend.tsx`, `CompetencyMiniChart.tsx` (cambio junto al valor; formateador `changeText` en `crossPeriod/utils/format.ts`), `EvidenceTrend.tsx`.
- `features/insights/components/InsightsContent.tsx` (prop `summaries`) y `CompetencyPairsChart.tsx` (prop `summary`).
- Páginas que montan estos contenedores: ajustar props (localizar con `useCrossPeriodInsights`/`useInsights`).
Orden interno: ports/adapters -> hooks -> `SummarySentence` -> componentes -> contenedores. Los de crossPeriod y los de insights se pueden repartir entre dos subagentes UI porque no comparten ficheros, salvo `SummarySentence.tsx`, que va primero.

## 6. Casos de uso (uno por fichero)
`getCrossPeriodSummaries.ts`, `getReviewSummaries.ts`, `buildTrendFacts.ts`, `buildAcrossReviewsFacts.ts`, `buildReviewCompetencyFacts.ts` (insight); `writeInsightSentences.ts` (rovo).

## 7. Prompts (borrador; `TODO(D-08)` definitivos pendientes)

Prefijo común:
> You write short captions for charts of an HR dashboard. The user message is JSON with figures that were already calculated. Use only those figures: copy every number exactly as given, in digits, and never calculate or estimate. Describe only how the figures move (up, down, stable, closer, further). Never judge, rate, rank or compare people, teams or managers, and never say anyone is good or bad. The data has no names, comments or links; never write any. Use the period labels and competency names exactly as given. Plain English, no emojis, no markdown. Each caption has one or two sentences and at most 160 characters in total. Reply with raw JSON only, no code fence and no other keys or text.

`ACROSS_REVIEWS` (se añade):
> Reply exactly {"peerAverage":"","ratingsWithEvidence":"","completion":"","selfPeersGap":"","competencies":"","evidence":""}. Write a caption only for the keys present in the data; use "" for the rest. "direction" and "streak" tell how the figure moved; "streak" is the number of latest reviews in a row moving that way. For selfPeersGap, "closing":true means self-reviews and peer ratings are getting closer. "competencies.down" lists the competencies that went down; name them. For ratingsWithEvidence you may use "changeSinceFirst" in points.

(Nota: las claves presentes en los hechos deciden cuáles son obligatorias; el guardrail acepta `""` solo para las claves ausentes. La clave `evidence` usa los hechos de `ratingsWithEvidence`; si se prefiere, `AcrossReviewsFacts` puede llevar `evidence` aparte, decisión de domain-impl sin cambiar el DTO.)

`REVIEW` (se añade):
> Reply exactly {"competencies":""}. Compare self and peers average per competency of ONE review: mention the competency with the biggest gap ("biggestGap") and the one with the smallest ("closestGap"), with the gap in points as given.

Se envían como JSON `{ kind, facts }` reconstruido campo a campo (como `toThemesData`), no el objeto crudo.

Ejemplos del wireframe que las cifras no respaldan: `Everyone answered before the window closed.` (la KPI es enviadas/esperadas, no dice si fue antes del cierre) y `Ownership is the only one going down` (el wireframe muestra Ownership con `0.0`). Con este diseño el LLM dirá algo como `All expected reviews were submitted.` Ver P3.

## 8. Tests obligatorios (AGENTS.md sección 7: cada regla nueva, en `__tests__` junto al servicio)

insight (`src/insight/domain/services/__tests__/`):
- `buildTrendFacts.test.ts`: dirección UP/DOWN/FLAT/MIXED, racha, `changeSinceFirst`, serie con `null` => undefined.
- `buildAcrossReviewsFacts.test.ts`: omite series con `null` (oculto <3 personas); `closing` por `|gap|`; conteo `up/flat/down` de competencias; no incluye ningún id, equipo ni nombre de persona (comprobación sobre el JSON serializado).
- `buildReviewCompetencyFacts.test.ts`: biggest/closest, < 2 competencias => undefined.
- `crossPeriodSummaries.test.ts`: la caché acierta (no llama al writer); cambiar una cifra o el filtro cambia la clave; writer falla => no guarda y reintenta en la siguiente (forma de la respuesta según P2); menos de 2 reviews => `hidden`; viewer manager no recibe cifras de fuera de su alcance; las samples no cuentan para no-HR (regla de `loadCrossPeriodContext`).
- `reviewSummaries.test.ts`: review `OPEN` => `hidden` sin llamar al writer; `aggregatesHidden` (<3 personas) => `hidden`; filtro de equipo cambia la clave.
- `competencyChange.test.ts` (sobre `aggregateAcrossReviews`): `change` positivo, negativo, 0.0, `null` si falta un lado y con la última review `null`.
- `sqlInsightSentenceRepository.test.ts` (infra): mismas cifras en otro orden dan la misma clave; el `DELETE` de caducidad es una sola sentencia con un parámetro; JSON corrupto se lee como ausente; no se guarda ningún id.
- Resolvers: ampliar `insightEntryPoints.test.ts` y `crossPeriodEntryPoints.test.ts`: permisos (sin rol => `FORBIDDEN`, payload inválido => `VALIDATION_ERROR`, nunca lanza) y `assertNoPeerAuthorLeak` sobre la respuesta.
rovo (`src/rovo/domain/services/__tests__/`):
- `guardrailInsightSentences.test.ts`: acepta `Peer ratings have gone up...`; rechaza número fuera del conjunto permitido, número en palabra (`seven`) fuera de conjunto, clave extra o ausente, no-string, > 160 caracteres, URL, `Peer A`, `rank`, `better than everyone`, `underperform`, `out of 5`.
- `writeInsightSentences.test.ts`: timeout => `err` sin el mensaje del error original; guardrail rechaza => `err`; el gateway recibe solo `{kind, facts}`.
- `forgeLlmInsightsGateway.test.ts` (ampliar): el mensaje `user` es el JSON reconstruido y el `system` es el prompt de cada `kind`.
- `rovo/resolvers/__tests__/anonymityAudit.test.ts`: añadir los dos resolvers nuevos.
Frontend: test de `changeText` (flecha, cero, null) y de `SummarySentence` (sin frase no pinta nada), si el repo ya tiene tests de componentes; si no, solo `changeText`.
Mirar la UI en el navegador contra los PNG v2 (CLAUDE.md), y `npm run validate` + `forge lint`.

## 9. Riesgos de anonimato y permisos

| Resolver | Expone | Control de rol (backend) |
| --- | --- | --- |
| `getCrossPeriodSummaries` | hasta 6 frases sobre cifras agregadas de las reviews `CLOSED` que el viewer puede ver | `guardInsightViewer()` como `getCrossPeriodThemes`; el alcance sale de `loadCrossPeriodContext` (HR admin todo; manager sus reportes; samples solo HR; resto `FORBIDDEN`) |
| `getReviewSummaries` | 1 frase sobre medias self/peers por competencia de una review `CLOSED` | `loadInsightContext` + `selectInsightPeople` como `getReviewThemes`; `hidden` con < 3 personas |

- Las frases se calculan desde el DTO que el propio viewer recibe, nunca desde filas. La fila de caché se comparte entre viewers con las mismas cifras: ninguna cifra distinta de las que ese viewer vería llega a la clave, y la fila no guarda quién la pidió.
- Riesgo residual 1: el filtro por equipo con equipos pequeños. Las cifras ya exigen >= 3 personas (`figuresOf`); las frases no añaden información que no esté ya en el DTO.
- Riesgo residual 2: el LLM podría describir una caída como juicio. Mitigado por prompt + patrones; el heatmap de equipos queda fuera para no enviar nombres de equipo.
- Riesgo residual 3: texto del LLM con un nombre alucinado. No se envía ningún nombre; el endurecimiento 5 de 3.3 lo cubre.
- Logs: no se registra el texto de las frases ni los hechos (solo `logRejection` con códigos), igual que los temas.
- Open review: sin frases (ver alcance).
- Nota de caché: `sqlCrossPeriodThemeRepository` ya incluye `reviewId` en su hash; la clave nueva no lo lleva a propósito (solo cifras).

## 10. D-11 `Review rules`

Tabla actual de D-11 (fila relevante): «Rovo sugiere y resume; no puntúa ni ordena | El agente o los prompts (D-08)».
Texto actual en `reviewRulesTopics.ts`, tema `Evidence and AI`: `Rovo suggests evidence and summarizes answers. It never gives ratings or ranks people.`
Revisión: sigue siendo cierto (resume; no puntúa ni ordena), pero los prompts cambian, así que D-11 obliga a revisar. Anonimato, umbrales de 3 y estados no cambian. Propuesta opcional, **pendiente de aprobación**:
`Rovo suggests evidence and summarizes answers and trends. It never gives ratings or ranks people.`
Si el usuario prefiere no tocarlo, se deja constancia en DECISIONS.md de que se revisó sin cambios (como en D-07 punto 14).

## 11. Textos de UI que necesitan aprobación

Ya existentes y reutilizables: `Generated by Rovo · may contain mistakes`, `by Rovo`.
Nuevos / por decidir:
1. Dónde va la etiqueta de IA para las frases: (a) icono `RovoSparkle` delante de cada frase con `aria-label="Generated by Rovo"` y tooltip `Generated by Rovo · may contain mistakes`, o (b) una sola línea `Generated by Rovo · may contain mistakes` bajo la línea de contexto. Recomiendo (a), sin texto visible nuevo.
2. Mientras carga o si falla: nada (recomendado).
3. Texto del cambio por competencia: `↑ 0.1`, `↓ 0.1`, `0.0` (formato del wireframe, sin texto nuevo).
4. Etiquetas de KPI: el wireframe v2 dice `Reviews completed`; el código dice `Completion`. No se cambia sin aprobación (P4).
Las frases las escribe el LLM; no se pre-aprueban textos concretos.

## 12. Preguntas abiertas

- P1. Frases del wireframe v2 de Propuestas de mejora (bloque 06): ¿están definidas allí como generadas por IA o son plantillas? Contrastar en Confluence (este agente no puede). Si son plantillas, el apartado A se resuelve sin LLM, sin caché y sin los riesgos de la sección 9; el usuario eligió LLM, pero conviene confirmarlo con la cita.
- P2. Fallo del LLM: ¿no mostrar nada (recomendado) o una frase determinista de respaldo? ¿El resolver devuelve `ok({hidden:false, sentences:{}})` o `err`? Recomiendo `ok` con `sentences` vacío para que la UI no pinte error.
- P3. `Everyone answered before the window closed.` y `Ownership is the only one going down.` no son derivables de las cifras del DTO (la completitud no mide el cierre; Ownership figura con `0.0` en el mismo wireframe). ¿Se acepta que el LLM escriba solo lo que las cifras respaldan?
- P4. El código dice `Completion`, `Ratings with evidence by review` y una frase estática bajo cada gráfico; el wireframe v2 dice `Reviews completed`, `Ratings with evidence` y la frase sustituye al texto estático. ¿La frase nueva sustituye a `Average rating per competency in each closed review...` / `Share of peer ratings...` o se suma? Propuesta: sustituir cuando haya frase, mantener el estático si no.
- P5. Una review: ¿solo `Self vs peers by competency` (lo que cubre el wireframe) o también `Peer rating distribution`? Recomiendo solo la primera. Además, esa frase (`Biggest gap in Ownership (1.1 points). Closest in Collaboration.`) es un cálculo trivial: ¿LLM igualmente o texto determinista en backend? Recomiendo determinista aquí, con la plantilla del wireframe, y dejar el LLM solo en entre-reviews; decisión del usuario.
- P6. TTL de 30 días y ausencia de tope de filas: provisional.
- P7. Texto de D-11 (sección 10): ¿cambiar o dejar?
- P8. Contradicción menor ya existente: D-18 dice «temas ... sin persistir», D-16 (revisada 2026-12-02) los persiste. Este plan sigue el comportamiento actual (persistido).
