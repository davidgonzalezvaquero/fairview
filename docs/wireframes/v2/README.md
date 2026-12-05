# Wireframes v2 — Propuestas de mejora

Copia de las imágenes de la página [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) de Confluence (`contentId 12582913`), descargadas el 2026-12-05.

> **Prioridad:** en las pantallas que cubren, estas imágenes y el texto de la página mandan sobre los wireframes v1 de [`../`](../README.md). En el resto sigue valiendo v1. Si la imagen y el texto de la página no coinciden, manda el texto y se avisa (ver «Diferencias» abajo).

| Fichero | Adjunto Confluence | `attachmentId` | Bloque | Qué muestra |
| --- | --- | --- | --- | --- |
| [`06-review-insights-closed.png`](06-review-insights-closed.png) | `image-20261204-082711.png` | `att12288012` | 06 | Insights de una review Closed: KPIs con frase, Self vs peers por competencia, distribución, `Ratings by user` con búsqueda y orden, temas de Rovo, heatmap relativo de `Projects and clients`, `Reviewer participation` |
| [`06-insights-across-reviews.png`](06-insights-across-reviews.png) | `image-20261204-082727.png` | `att12582943` | 06 | Insights generales: KPIs con mini barras, líneas por competencia (Self discontinua, Peers continua), `Ratings with evidence`, `Teams over time`, `Themes over time` |
| [`06-insights-across-reviews-empty-old-brand.png`](06-insights-across-reviews-empty-old-brand.png) | `image-20261204-081256.png` | `att12582936` | 06 | Empty state de Insights generales. **Marca antigua** (rosa) y no enlazado en la página: vale solo para la maqueta y el texto |
| [`06-empty-review-illustration.svg`](06-empty-review-illustration.svg) · [`.png`](06-empty-review-illustration.png) | `fairview-empty-review.svg`, `image-20261204-082842.png` | `att12582957`, `att12582950` | 06 | Ilustración del empty state. En la app: [`static/frontend/src/assets/fairview-empty-review.svg`](../../../static/frontend/src/assets/fairview-empty-review.svg) (mismo fichero) |
| [`07-pending-reviews-closed-message.png`](07-pending-reviews-closed-message.png) | `image-20261204-082807.png` | `att12812298` | 01, 07 | Sidebar con badge, `Pending reviews` con el mensaje de review cerrada |
| [`10-fairview-logo-source.png`](10-fairview-logo-source.png) | — (lo aporta el usuario) | — | 10 | Logo original a 1024×790. Versión para la app: [`static/frontend/src/assets/fairview-logo.svg`](../../../static/frontend/src/assets/fairview-logo.svg) (vector, 32 px por defecto, mismos colores) |

Los adjuntos `image-20261204-080457.png`, `-081235.png` y `-081557.png` son las mismas pantallas con la marca antigua y no se han guardado.

## Diferencias entre imagen y texto de la página

- **Bloque 07:** el texto pide un mensaje *informativo* con `“2026 year-end review” has closed. Pending reviews can no longer be submitted.`; la imagen muestra un `SectionMessage` *warning* con otro texto y `Dismiss`.
- **Bloque 06, empty state de Insights generales:** el texto da solo `Insights across reviews appear after your second closed review.`; la imagen (marca antigua) añade título, segunda frase y el botón `View performance reviews`.

## Estado

Qué está hecho y qué falta de estas imágenes: [`docs/SLICES.md`](../../SLICES.md) («Propuestas de mejora 06 (segunda vuelta), 09 y 10») y [`docs/DECISIONS.md`](../../DECISIONS.md) («Colores de marca en gráficos — revisada»).

## Cómo actualizarlas

1. `listConfluenceAttachments` con `contentId: "12582913"` (MCP de Atlassian, `cloudId: one-atlas-aklz.atlassian.net`).
2. `downloadConfluenceAttachment` por cada `attachmentId` y ejecutar el `downloadCommand` devuelto.
3. Comprobar en el HTML de la página (`getConfluenceContent`, `content_format: html`) qué adjuntos aparecen de verdad (`data-alt`); los demás suelen ser versiones antiguas.
