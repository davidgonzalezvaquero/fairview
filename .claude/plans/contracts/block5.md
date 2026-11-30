# Contrato bloque 5: FV-8 (My results y página de respuestas por persona)

Tipos: `@shared/types` (`shared/types/myResults.ts`, ya escrito; no cambiarlo). `PersonAnswersView` no cambia. Autorizado por el usuario antes de cerrar FV-0…FV-7 (2026-11-30). Definición: Confluence 3964929, «Respuestas de una persona», «My reviews» y «My results».

## Decidido (2026-11-30)

- `Evidence items` = items de la autoevaluación + items de compañeros (estos solo con 3 de 3). Es una cifra; los items de compañeros no se cargan nunca (D-03).
- Columna `Evidence` de la tabla = % de respuestas peer con evidencia (D-15).
- La página de respuestas tiene URL real (`view.createHistory`) y sustituye al panel (D-05).
- Textos provisionales: `Back to My reviews`; KPIs `Self-rating`, `Peers average`, `Evidence items`; sección de barras `Self vs Peers`; sin 3 de 3, `—` y `Peer scores show once 3 peers answer.`; sin reviews cerradas no se pinta la sección `My results`; errores `Unable to load your results`.
- Flechas de la página de persona: orden y filtros de la tabla.
- `Context` del resumen no se envía en My results (llega vacío); HR lo sigue viendo. Sale de señales de proyecto que incluyen notas de compañeros.

## Backend (domain-impl)

| `functionKey` | Permiso | Firma |
|---|---|---|
| `getMyResults` | cualquier usuario (`answer/resolvers/guardReviewer`) | `<GetMyResultsRequest, Result<GetMyResultsResponse>>` |
| `getMyResultDetail` | igual | `<GetMyResultDetailRequest, Result<GetMyResultDetailResponse>>` |

- Casos de uso en `insight/domain/services/{getMyResults,getMyResultDetail}.ts`, con `actorAccountId` del contexto. Reutilizar `groupAnswersByPerson`, `calculateScores`.
- Solo reviews `CLOSED` en las que el actor es participante. Inexistente, no cerrada o ajena: el mismo `NOT_FOUND`.
- Filas por `periodTo` descendente (desempate por nombre).
- Resumen: `summaries.findSummary` solo si es elegible 3/3; mapear campo a campo (sin `accountId`).
- Puerto nuevo en `InsightDataReader`: `countPeerEvidenceItems(reviewId, revieweeId): Promise<number>`; SQL que solo cuenta (asignaciones PEER, `SUBMITTED`, no retiradas), una query por statement. Se llama solo si elegible. Self: `listSelfEvidence(...).length`, solo con self enviada.
- Antes de responder, `assertNoPeerAuthorLeak`; `Result<T>`, sin excepciones, `console.error`/`logError` sin ids de persona. Registrar en `app/resolvers.ts`.
- Ningún cambio en `manifest.yml`.

Posee: `src/insight/**`, `src/app/resolvers.ts`.

## Frontend (ui-impl)

- `ports/MyResultsApi.ts`, `adapters/forgeBridgeMyResultsApi.ts`, inyectado en `app/dependencies.ts`.
- `features/myReviews/**`: tabla en `My reviews` bajo las cards (`Review`, `Self`, `Peers avg`, `Evidence`, botón `View`; PNG `docs/wireframes/06-my-reviews.png`) y detalle: nombre de la review, `Back to My reviews`, 3 KPIs, barras Self vs Peers por pregunta (self ámbar, peers teal, con el valor en texto), `SummaryByRovo` si llega. Nada de respuestas individuales. El detalle es estado interno, sin URL.
- Página de respuestas (PNG 05): breadcrumb `Reviews / <review> / Answers`, avatar y nombre, `Back to insights`, flechas anterior/siguiente con `N of M`, KPIs, preguntas y `Summary by Rovo`. No copiar del PNG el color por nota ni los enlaces de evidencia de peers (D-03). Reutiliza `features/insights/answers/**`.
- Orden, `N of M` y nombre de la review: `getInsights({ reviewId, teamId, projectKey })` (`people`, `reviewName`). El frontend no ordena. Primera/última: flecha deshabilitada.
- Navegación: `ports/NavigationPort.ts` + adapter con `view.createHistory()` de `@forge/bridge`, con historial en memoria si falla (vite local). Ruta `/reviews/<reviewId>/people/<personKey>?team=<teamId>&project=<projectKey>`; nada más en la URL. Cargar o recargar esa ruta abre la sección Reviews (solo si el menú del backend la incluye) en esa página; Atrás del navegador y `Back to insights` vuelven al detalle en la pestaña Insights, conservando filtros y devolviendo el foco a la fila. Elegir un elemento del menú lateral vuelve a `/`.
- Componentes <= ~100 líneas, `cssMap` en el mismo `.tsx`, tokens ADS, sin estilos inline, accesibles.

Posee: `static/frontend/src/**`.

## Tests obligatorios (backend)

- Solo lo propio: un actor ajeno, una review `OPEN` y una inexistente dan el mismo `NOT_FOUND`.
- 0, 2 y 3 de 3 peers: sin 3, nada peer (media, %, media por pregunta, resumen, items) y no se llama a `countPeerEvidenceItems`.
- La respuesta no contiene `accountId`, `assignmentId`, `answerId`, etiquetas `Peer`, comentarios ni URLs de evidencia.
- `Evidence items` suma self y peers; self sin enviar no cuenta.
