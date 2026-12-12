# Wireframes — copia local

Copia de los **7 adjuntos PNG** de la página [Definición funcional](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) de Confluence. Se guardan aquí para poder revisarlos sin depender del enlace externo a [Fairview — Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv), que se renderiza con JavaScript y no se puede abrir como texto plano.

> **Versión 2:** las imágenes de [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) están en [`v2/`](v2/README.md) y mandan sobre estos PNG en las pantallas que cubren (Insights, Insights generales, Pending reviews, logo).

> **Versión 3:** las capturas de Figma de [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) están en [`v3/`](v3/README.md) y mandan sobre v1 y v2 en las pantallas que cubren (wizard, modal de lanzar, People de una Draft, formulario), salvo el fondo gris, que no se aplica.

> **Fuente de verdad:** los PNG. Los ficheros `*.ocr.txt` son transcripciones automáticas (Tesseract) y pueden contener errores: sirven para buscar texto, **no para copiar textos de UI sin contrastar con la imagen**.

| Fichero local                                              | Adjunto Confluence          | `attachmentId` | Pantalla                                                    |
| ---------------------------------------------------------- | --------------------------- | -------------- | ----------------------------------------------------------- |
| [`01-reviews-list.png`](01-reviews-list.png)               | `image-20261125-070407.png` | `att5406722`   | Lista `Reviews`                                             |
| [`02-new-review-wizard.png`](02-new-review-wizard.png)     | `image-20261125-070528.png` | `att5341186`   | Wizard `New performance review`                             |
| [`03-review-detail-draft.png`](03-review-detail-draft.png) | `image-20261125-070705.png` | `att5406728`   | Detalle de review en Draft (People con peers asignados)     |
| [`04-insights-open.png`](04-insights-open.png)             | `image-20261125-070757.png` | `att5537796`   | Detalle Open/Closed: Insights, KPIs, tablas y mapa de calor |
| [`05-person-answers.png`](05-person-answers.png)           | `image-20261125-070851.png` | `att5406735`   | Respuestas de una persona con `Summary by Rovo`             |
| [`06-my-reviews.png`](06-my-reviews.png)                   | `image-20261125-070941.png` | `att5406741`   | `My reviews` y `My results`                                 |
| [`07-peer-answer-form.png`](07-peer-answer-form.png)       | `image-20261125-071015.png` | `att5505027`   | Formulario de evaluación peer con evidencias sugeridas      |

Cada PNG tiene al lado un `*.ocr.txt` con el texto extraído.

## Cómo actualizarlos

1. `listConfluenceAttachments` con `contentId: "3964929"` (MCP de Atlassian, `cloudId: one-atlas-aklz.atlassian.net`).
2. `downloadConfluenceAttachment` para cada `attachmentId` y ejecutar el `downloadCommand` devuelto.
3. Si cambia el contenido, regenerar los `*.ocr.txt` (OCR con Tesseract, escala ×3 y umbral PSM 11).
