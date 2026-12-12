# Wireframes v3 — Improvements v2

Capturas de los frames de Figma enlazados desde la página [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) de Confluence (`contentId 19628033`, autora Elena Bastida), exportadas el 2026-12-12 a 1400 px de ancho. Fichero de Figma: `ilKAWaigNWlecLaHSOaQn8`.

> **Prioridad:** en las pantallas que cubren, la página Improvements v2 y estas imágenes mandan sobre [`../v2/`](../v2/README.md) y sobre los wireframes v1, con las excepciones de [`docs/DECISIONS.md`](../../DECISIONS.md) («Improvements v2»). Si la imagen y el texto de la página no coinciden, manda el texto.

| Fichero | Nodo Figma | Bloque | Qué muestra |
| --- | --- | --- | --- |
| [`04-wizard-details.png`](04-wizard-details.png) | `13:766` | 04 | Wizard, paso Details: Cancel/Next en la cabecera, stepper, placeholder del nombre, fechas de ancho fijo en parejas |
| [`04-wizard-people.png`](04-wizard-people.png) | `12:911` | 02, 04 | Wizard, paso People: rejilla de equipos sin scroll propio y tarjetas alineadas arriba |
| [`05-launch-modal.png`](05-launch-modal.png) | `34:800` | 05 | Modal `Launch review?` con el aviso después del párrafo |
| [`06-draft-people.png`](06-draft-people.png) | `20:4633` | 06 | Detalle Draft, People: sin KPIs, línea `8 users · 20 peer reviews`, tags de compañeros, icono de aviso centrado |
| [`07-answer-form.png`](07-answer-form.png) | `43:5542` | 07 | Formulario de evaluación: 2/3 pregunta y 1/3 evidencias en `discovery`, mensaje debajo de la tarjeta, logos por tipo de evidencia |

## Diferencias con lo que se implementa

- **Fondo gris:** todas las capturas tienen la página en `elevation.surface.sunken` y los contenedores blancos sin borde (bloque 02). **No se aplica:** la app sigue con fondo blanco y tarjetas con borde (decisión del usuario, 2026-12-12).
- **Bloque 07:** la captura aún muestra el botón `Save`; el texto de la página pide quitarlo porque el formulario guarda solo. Manda el texto.
