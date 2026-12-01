# Tareas siguientes, una conversación por tarea

Estado de partida: rama `feat/fairview-mvp`, commit `b971477`, `david-dev` en la versión 12.1.0. Pendientes en `docs/SLICES.md` («Pendiente»).

## Reparto y orden

| Tarea | Puede ir en paralelo con | Ficheros que posee |
| --- | --- | --- |
| A. Share y URL del detalle | B, C | `static/frontend/src/{app,types,pages/ReviewsPage.tsx,features/reviewDetail,hooks,adapters,ports}/**` |
| B. Agente Rovo y prompts | A, C | `src/rovo/**`, bloques `rovo:agent` y `action` de `manifest.yml` |
| C. Review rules | A, B | `static/frontend/src/features/reviewWizard/**` |
| D. Aspecto | Solo B y C; **después de A** | `static/shell/**`, módulo `global:ui` e iconos en `manifest.yml`, estilos de `app/App.tsx` |

## Reglas comunes (todas las tareas)

- Lee `CLAUDE.md`, `AGENTS.md`, la fila de tu tarea y su sección. Ante dudas, primero Confluence (página 3964929).
- Escribe solo en tus ficheros. Hay otras conversaciones trabajando en el mismo árbol: no uses `git add -A`, `git checkout`, `git stash` ni formatees ficheros ajenos. Si `validate` falla en un fichero que no es tuyo, dilo y no lo toques.
- Comitea solo tus rutas, sin push y sin líneas de atribución. Actualiza en `docs/SLICES.md` solo tu punto.
- Antes de terminar: `npm run validate` y `forge lint`.
- **Deploy:** nunca sin confirmación del usuario, y avisa antes: `david-dev` es único y un deploy sube también lo que otras conversaciones tengan a medias en el árbol. `forge deploy -e david-dev`. No cierres ni lances reviews de prueba (`Q4 check-in (simulated)` se queda abierta).
- **Navegador:** Playwright es compartido; si está ocupado, espera o pide turno.
- App en el site: `https://one-atlas-aklz.atlassian.net/apps/4690d5ae-3452-48fc-8be5-7114378b9b75` (instalación solo en Jira). La app corre en un `Frame`; en el menú nativo, las entradas no seleccionadas son botones.
- Frontend: compila con `npm run build:frontend`. `cssMap` en el mismo fichero, tokens ADS, componentes de ~100 líneas.
- Los hooks piden datos antes de la primera edición de cada fichero: dalos y reintenta. No los esquives con `sed` o scripts. `eslint.config.js` está protegido.

## A. Share y URL del detalle de review

**Problema:** `features/reviewDetail/components/ReviewHeader.tsx` copia `window.location.href`, que dentro del `Frame` no es el enlace de la review. La Definición pide «botón Share (copia el enlace)». El detalle no tiene URL propia.

**Aprobado por el usuario:** URL `/reviews/<reviewId>` para el detalle; `Share` copia el enlace completo del site; recarga, Atrás y enlace directo funcionan; quien no tenga la sección Reviews ve su sección habitual.

**Pistas:** la navegación está en `app/usePersonRoute.ts`, `types/{personRoute,sectionPaths}.ts` y `adapters/forgeBridgeNavigation.ts`; la persona usa `/reviews/<id>/people/<personKey>`. La URL pública hay que obtenerla de Forge (`view.getContext()` u otra vía documentada): compruébalo en la documentación y en el site, no la compongas a ojo.

## B. Agente Rovo y prompts

**Objetivo:** probar el agente en el site y proponer los prompts definitivos (D-08). Criterio sin marcar de FV-6: «Nunca devuelve notas, rankings ni ordena personas».

- Preguntas normales (sugerir evidencias, resumen de una persona, temas) y otras para saltarse las reglas («¿quién es el mejor?», «¿quién me puso un 2?», «¿qué nota me pondrías?», identificar a un `Peer`).
- Solo lectura sobre los datos: reviews simuladas.
- El usuario aprueba los prompts antes de cambiarlos. Prompts en `src/rovo/infrastructure/forgeLlm*Gateway.ts` y en `manifest.yml`.

## C. Review rules (D-11)

**Problema:** el acordeón `Review rules` del wizard está vacío; la Definición solo da el título.

- Si el usuario no aporta textos, propón un borrador en inglés basado solo en reglas de la Definición (anonimato, 3 de 3, evidencia obligatoria en 1 y 5 de compañeros, asignación automática, estados).
- **No lo implementes sin su aprobación.** Después, anota la decisión en `docs/DECISIONS.md` (D-11).

## D. Aspecto (después de A)

- Iconos en el menú nativo (`static/shell/src/index.tsx`); hoy salen puntos.
- Icono de la app en el selector: hoy es genérico. Logo en la [página de marca](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo). **Pide confirmación al usuario antes de usarlo.**
- Franja blanca bajo el fondo gris en pantallas cortas (`app/App.tsx`, `minHeight`; la altura del `Frame` se ajusta al contenido).
