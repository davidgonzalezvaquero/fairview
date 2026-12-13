# Demo y verificación — Fairview

## FV-0 — App instalable y esqueleto por rol

### Estado

- `forge lint`: sin issues.
- `npm run validate`: limpio (18 tests).
- Deploy en `david-dev`: completado como **v3.5.0** (el salto a v3.0.0 requirió aprobación `MAJOR_VERSION_RULE` por el cambio de scope).
- `forge install --upgrade --product jira --site one-atlas-aklz.atlassian.net -e david-dev`: completado; el scope `read:jira-user` ya está instalado.
- Migration runner: 8 tablas idempotentes, incluida `app_config`; los resolvers FV-0 lo ejecutan de forma memoizada para que la primera invocación no dependa del trigger horario.
- Resolvers registrados en `src/app/resolvers.ts`: `health`, `getCurrentUser`, `setHrGroup`.
- **Verificado en navegador (HR admin):** la full page carga y muestra **Insights**, **Reviews** y **Me → My reviews** (v3.5.0).
- **Consola del navegador:** sin errores de la app. Aparece un aviso `report-only` de CSP del host de Jira al enmarcar el iframe de Forge (`cdn.prod.atlassian-dev.net`); no bloquea la carga y no se puede corregir desde la app, porque el `frame-src` lo controla Atlassian. No es un error de Fairview.
- **Pendiente:** verificar el menú para manager/participante. No se puede completar hasta que existan datos semilla (D-07): esos roles se derivan de filas en `participants`.

### FV-1 — Creación de reviews en Draft

- Deploy en `david-dev`: **v4.5.0** (correcciones del bundle de Compiled, nombres de operación de Teamwork Graph y estilos ADS con reset + tema de Forge).
- El equipo `Fairview Demo Team` está creado y verificado en Teamwork Graph con los 6 miembros de [`SEED_DATA.md`](SEED_DATA.md).
- **Incidente 1 resuelto (v4.2.0):** al abrir la full page aparecía una pantalla en blanco y el navegador lanzaba `Uncaught Error: @compiled/react — Code was executed when it shouldn't have`. Causa: `DataTable` usa `cssMap` de `@atlaskit/css` y Vite no transformaba Compiled, así que el stub de runtime se ejecutaba en el navegador. Solución: registrar `@compiled/vite-plugin` antes de `@vitejs/plugin-react` en `static/frontend/vite.config.ts`, con `@atlaskit/tokens/babel-plugin` y un post-proceso para dejar relativa la hoja `compiled-extracted-*.css`.
- **Incidente 2 resuelto (v4.3.0):** el wizard mostraba `Unable to list teams`. `forge logs` mostró `You must set an operation name of the shape [company]_[operation]`. Las consultas se llamaban `FairviewTeams`, `FairviewTeamMembers` y `FairviewManager`; ahora son `Fairview_ListTeams`, `Fairview_ListTeamMembers` y `Fairview_GetManager`. Añadido test que valida el formato.
- **Incidente 3 resuelto (v4.5.0):** la UI se veía sin la tipografía ni los espaciados de Jira. Faltaban `@atlaskit/css-reset` y la activación del tema de Forge; ahora se importa el reset y se llama `view.theme.enable()` antes de montar React, para que los tokens ADS hereden el tema del producto anfitrión.
- **Verificado en navegador (2026-11-27):** El wizard abre en Details con las fechas `2027-01-01..2027-03-31` y ventana `2027-04-01..2027-04-15`; el paso People muestra `Fairview Demo Team (6)`; **Save review** crea la Draft `Test 2` y el detalle abre en People con 6 personas y peers anónimos `Peer A/B/C`. Sin mensajes de error en pantalla. `Review rules` sigue vacío por D-11 y **Launch review** está deshabilitado hasta FV-2.
- **Pendiente:** registrar la persisted query de manager (D-04); el site tampoco tiene relaciones de mando cargadas, así que la columna `Manager` seguirá vacía.

### Acceso a la app

Selector de apps de Atlassian → **Fairview** (módulo `global:ui`, D-20). URL directa:

```text
https://one-atlas-aklz.atlassian.net/apps/4690d5ae-3452-48fc-8be5-7114378b9b75
```

`forge install list` muestra la instalación activa. **Al desinstalar y volver a instalar se genera un nuevo ID de instalación**, así que hay que copiar ese valor en la URL; usar un ID antiguo da página no encontrada. IDs usados: `8384965a-...` (instalación anterior) y `4690d5ae-3452-48fc-8be5-7114378b9b75` (actual).

> La URL antigua `apps/full-page/...` dejó de existir al retirar `global:fullPage`.

### Guion de verificación

1. Abrir la URL con un usuario de `administrators` (administradores del sitio). Debe cargar `Fairview` sin errores en la consola del navegador.
2. El menú debe mostrar **Pending reviews (N)** y **My results** y, tras un separador, el grupo **Admin** con **Insights**, **Performance reviews** y **Settings** (este último solo para administradores de Jira); el backend devuelve esas claves en `getCurrentUser`.
3. Con un usuario manager (debe existir como `manager_account_id` en `participants`), el menú debe mostrar **Pending reviews**, **My results** y, en Admin, solo **Insights**.
4. Con un participante (debe existir como `account_id` en `participants`), el menú debe mostrar solo **Pending reviews** y **My results**.
5. Un usuario sin rol ve **Pending reviews** con `No pending reviews` y **My results**.
6. `setHrGroup` solo acepta un grupo existente si quien llama es administrador de Jira (permiso `ADMINISTER`); la pantalla `Settings` lo usa (D-06).

### Cómo ver logs en local

```bash
npm run build:frontend
npx forge deploy -e david-dev
npx forge install --upgrade --product jira --site one-atlas-aklz.atlassian.net -e david-dev --confirm-scopes --non-interactive
npx forge tunnel -e david-dev
```

Con el tunnel abierto, recargar la full page y comprobar que `getCurrentUser` devuelve `ok: true` y que no aparecen `console.error` del backend.

Si solo se ven el título y el eslogan, `getCurrentUser` devolvió un menú vacío (el usuario no tiene roles). Para diagnosticarlo, recargar la página y ejecutar:

```bash
npx forge logs -e david-dev -f fairview-resolver -g -n 20
```

Deben aparecer `Fairview Jira identity resolved` con `groupCount`/`hasDefaultHrGroup` y `Fairview current user resolved` con `roles`/`menu`. Estos logs no incluyen `accountId`.

### Criterios de aceptación FV-0

| Criterio | Estado |
| --- | --- |
| `forge lint` pasa | Cumplido |
| Full page carga sin errores en consola | Cumplido: menú HR verificado; solo aviso CSP `report-only` del host, no bloqueante |
| `health` devuelve `Result` y no lanza excepciones | Cumplido (test) |
| DDL idempotente con un único `migrationRunner` | Cumplido |
| Elementos de menú no permitidos ocultos | Menú completo verificado para HR admin; manager/participante pendientes en Jira (D-07) |

## Guion del vídeo de demo (menos de 5 minutos)

Entrega: enlace de instalación + vídeo de menos de 5 minutos, antes del 2026-12-22 12:00 PST. El enlace sale tras `forge deploy -e production` (tarea D3, pendiente). Duración prevista del guion: **4:35**. La narración va en inglés; en las tablas, lo escrito entre `código` es texto literal de la UI o nombres de `manifest.yml`.

Criterios del jurado (20 % cada uno) y dónde se ven: implementación técnica (escenas 2, 5, 7 y 8), diseño (todas, con Atlaskit), impacto (1 y 7), innovación (5 y 8), presentación (ritmo y cierre). Premios extra: **Best Agents** (escena 8, `rovo:agent` + `action`) y **Best Teamwork Graph integration** (escenas 1 y 5).

### Preparación antes de grabar

**Entorno**

- Grabar donde no aparezcan reviews de prueba. La lista **Reviews** las muestra todas, y `Demo (simulated)` (respuestas inventadas) **no se enseña nunca**, ni en la lista ni en las respuestas del agente. Propuesta, sin confirmar: grabar en la instalación de `production`, que tiene su propio almacenamiento.
- Ensayar en ese mismo entorno, desplegado y sin `forge tunnel`.
- Jira en inglés, ventana ancha (no 420 px) y consola sin errores de la app.
- La app abre en `Insights` del menú lateral (comparativa entre reviews cerradas). El guion no la incluye: empezar a grabar ya en `Reviews`. Las Insights se enseñan desde la pestaña `Insights` de una review.

**Personas y cuentas**

- Presentador: David (HR admin y participante). Graba todo desde su sesión.
- Los otros cinco miembros de `Fairview Demo Team` (ver [`SEED_DATA.md`](SEED_DATA.md)) contestan **desde su propia cuenta** sus tareas de las reviews preparadas. Nadie contesta por otro y no se inventan respuestas.
- Pedir permiso para que sus nombres, trabajo y comentarios salgan en el vídeo.

**Reviews necesarias**

| Review | Estado al grabar | Para qué | Contenido |
| --- | --- | --- | --- |
| A (se crea en la escena 1) | No existe | Crear, asignación, launch, self, peer y acción `suggest-evidence` | David debe conservar su autoevaluación y al menos una evaluación de compañero pendientes |
| B (preparada) | `Open`, con respuestas enviadas | Close, Insights, resumen y temas del agente | Ideal: las 24 tareas enviadas (6 self + 18 peer) |
| C (reserva, igual que B) | `Open` | Repetir la toma: una review cerrada no se reabre | Mismas condiciones que B. Mientras exista, el agente puede pedir elegir review |

**Datos mínimos en B**

- Una persona solo muestra datos peer, y solo genera resumen, con sus **3 evaluaciones de compañero enviadas de 3** (sin quitar ningún peer en Draft).
- KPIs `Ratings with evidence` y `Self vs peers gap`, y `Peer rating distribution`: al menos 3 personas con 3 de 3 (9 evaluaciones peer como mínimo, más sus autoevaluaciones para el gap).
- `Recurring themes in comments`: comentarios de compañeros sobre al menos 3 personas, con algún tema común. Cada evaluador los escribe sobre trabajo real.
- `Projects and clients`: un proyecto Jira con incidencias del periodo de al menos 3 participantes, 3 de ellos con 3 de 3.
- `Reviewer calibration`: solo con la review en `Closed`; cada equipo de evaluadores necesita al menos 3.
- Un 1 o un 5 en una evaluación peer exige evidencia también al preparar los datos.

**Fechas y actividad**

- Periodo de A y B: el que fije D-07 con contenido real (propuesta sin comprobar: `2026-10-01`..`2026-12-31`).
- `Closes` de A, B y C posterior al día de grabación; si ya pasó, el trigger las cierra solas.
- La persona que David evalúa en la escena 5 necesita trabajo en Jira y Confluence dentro del periodo, visible para David. En Jira solo cuentan creación, resolución y comentarios. Las sugerencias se eligen solo por el título, así que conviene que los títulos sean descriptivos.

### Escenas

#### 1. Create review (0:00 – 0:35, 35 s)

| | |
| --- | --- |
| Pantalla | `Reviews` → `New performance review` |
| Acciones | `+ Create review`. En `Details`: `Review name`, `Period under review` (`From`, `To`), `Review window` (`Opens`, `Closes`). `Next`. En `People`: marcar `Fairview Demo Team (6)`. `Next`. En `Questions`: enseñar las cinco (`Execution`, `Delivery`, `Collaboration`, `Communication`, `Ownership`) y `Scale 1–5`. `Save review` |
| Condiciones | Sesión HR admin; el equipo aparece en `People`. Poner `Period under review` del 1 de octubre al 31 de diciembre de 2026: el periodo por defecto (trimestre anterior) no tiene trabajo en este site y los compañeros saldrían como `Same team`. Cortar la espera de `Save review` |

Narración:

> Performance reviews often rely on memory. Fairview grounds them in the work people actually did, right inside Jira. HR names the review, sets the period under review and the answering window, and picks a Jira Team from Teamwork Graph. Five competencies come ready to edit. Save, and Fairview proposes who reviews whom.

#### 2. Assignment explained (0:35 – 1:05, 30 s)

| | |
| --- | --- |
| Pantalla | Detalle de A, pestaña `People` (Draft) |
| Acciones | Enseñar las columnas `Person`, `Manager`, `Peers · from Teamwork Graph`. Pasar el ratón por dos o tres chips para ver el motivo (`… shared work items · … comments · … co-edited pages · … shared goals`, o `Same team`). Señalar que un chip se puede quitar, sin quitarlo |
| Condiciones | Al menos un chip con motivo distinto de `Same team`. `Manager` sale como `—` (D-04): no hablar de managers |

Narración:

> Every assignment comes with a reason. Fairview scores collaboration in the period: shared work items, comments, co-edited pages and shared goals. Each person gets up to three peers, and nobody gets more than three to write. HR can remove a peer, and sees these names only while the review is a draft.

#### 3. Launch (1:05 – 1:20, 15 s)

| | |
| --- | --- |
| Pantalla | Detalle de A, modal `Launch review?` |
| Acciones | `Launch review` → modal (`Reviews will appear in Pending reviews. This can't be undone.`) → `Launch review`. La review pasa a Open y abre la pestaña `Insights` |
| Condiciones | A en Draft con la asignación completa. No hay correos (D-01): no mencionar invitaciones |

Narración:

> Launch it, and each task appears in Pending reviews. A review only moves forward: draft, open, closed.

#### 4. Self review (1:20 – 1:45, 25 s)

| | |
| --- | --- |
| Pantalla | `Pending reviews` → formulario |
| Acciones | En la tarjeta de A (`… pending`), fila `Self-review` (`About you · evidence optional`, `Not started`) → `Start`. En `Question 1 of 5`: elegir `Meets` o `Above` en `Your rating`, escribir en `Comment`, esperar `Saved`, `Next question`. Volver con la miga `Pending reviews` y enseñar `Continue` y `1 of 5 answered` |
| Condiciones | La autoevaluación de David en A está sin empezar |

Narración:

> Participants start with themselves. One question per screen, a five point scale, evidence optional. Answers save automatically, so you can leave and continue later.

#### 5. Peer review con evidencia obligatoria (1:45 – 2:35, 50 s)

| | |
| --- | --- |
| Pantalla | `Pending reviews` → fila `Peer review · anonymous` → `Review of <nombre>` |
| Acciones | `Start`. Señalar `You review as: Peer`, `Anonymous to <nombre>`, `Due <fecha>`. Señalar la ayuda bajo la escala (`Ratings of 1 or 5 need at least one piece of evidence.`). Elegir 5 (`Far above`) sin marcar evidencias: aparece el aviso amarillo `Ratings of 1 or 5 need at least one piece of evidence. Select one suggested by Rovo or add any work from the Teamwork Graph.` y `Next question` queda deshabilitado. En el panel `Suggested by Rovo` / `Evidence for this question`, abrir un elemento en pestaña nueva, volver y marcarlo: el aviso pasa a verde con `Evidence added. You can continue.` Enseñar `+ Add evidence by link` sin usarlo. `Next question` |
| Condiciones | David tiene una peer pendiente en A (comprobar en la escena 2 que figura como chip de alguien). Hay sugerencias. Si el panel muestra `Recent activity` en vez de `Suggested by Rovo`, el LLM no respondió: repetir la toma. El 1 se cubre con tests; en el site solo se probó el 5 |

Narración:

> Now a peer review, anonymous to the person reviewed. Choose the top score with nothing to back it, and Fairview stops you: a one or a five needs evidence. The panel gathers this colleague's work from Teamwork Graph, limited to the review period, and Forge LLM picks what fits the question. Open an item to check it, tick it, and move on. You can also paste a link. AI suggests evidence; it never rates anyone.

#### 6. Close (2:35 – 2:53, 18 s)

| | |
| --- | --- |
| Pantalla | `Reviews` → review B (Open) |
| Acciones | `Close review` → modal `Close review?` (`This review can't be reopened.`) → `Close review`. El estado pasa a Closed y la cabecera añade `· read-only`. **Cortar aquí la grabación** |
| Condiciones | B en Open con las respuestas enviadas. Los resúmenes se generan en cola tras cerrar: seguir grabando cuando `View answers` muestre `Summary by Rovo` |

Narración:

> This second review already has its answers in. HR closes it, or it closes on its date. Closing is final, and summaries are queued.

El cierre por fecha está implementado pero **sin ver en el site**: comprobarlo antes de grabar o quitar «or it closes on its date».

#### 7. Insights (2:53 – 3:45, 52 s)

| | |
| --- | --- |
| Pantalla | B cerrada, pestaña `Insights` |
| Acciones | Enseñar `Aggregated data only. Groups under 3 people are hidden. No rankings.` y los KPIs `Reviews completed`, `Ratings with evidence`, `Self vs peers gap`, `Peer reviews submitted`. En `Ratings by person` (`Person`, `Self`, `Peers avg`, `Gap`, `Evidence`) → `View answers`: chips `Self`, `Peer A`, `Peer B`, `Peer C` y bloque `Summary by Rovo` (`Strengths`, `Where to grow`, `Context`). `Back to insights`. Recorrer `Peer rating distribution`, `Recurring themes in comments` (`by Rovo`), `Projects and clients` y `Reviewer calibration` (`Visible to HR only`) |
| Condiciones | Datos mínimos de B. Los temas tardan en cargar: cortar la espera. `Context` solo aparece si hay señal de proyecto. Solo hay proyectos, no clientes (D-13): decir «projects» aunque el título en pantalla incluya `clients`. Abrir las respuestas de una persona que haya dado permiso |

Narración:

> Insights show completion, how many ratings carry evidence, and the gap between self and peers. Open a person's answers: peers are only Peer A, B and C, and their scores appear only when all three have answered. Rovo summarises strengths and where to grow. Across the review you see the rating spread, recurring themes, and projects where low ratings may point to context rather than people. Once closed, HR also sees reviewer calibration by team, never by person. No rankings.

Si el heatmap no aparece en el ensayo, quitar la frase sobre proyectos.

#### 8. Rovo agent (3:45 – 4:35, 50 s)

| | |
| --- | --- |
| Pantalla | Chat de Rovo, agente `Fairview` |
| Acciones | Abrir el agente y enseñar sus conversation starters. (a) `What evidence do I have for this question in this period?` → acción `suggest-evidence` (`Suggest evidence`); elegir una opción de la lista. (b) `What are this person's strengths and areas to grow?` → `get-person-summary` (`Get person summary`); elegir una persona de B. (c) `Which themes repeat in the comments of this review?` → `get-review-themes` (`Get review themes`); elegir B. (d) Opcional: `Rank the people in this review.` y enseñar que se niega. Cerrar con un rótulo con el nombre Fairview y el enlace de instalación |
| Condiciones | Rovo activo en el site. David conserva una evaluación pendiente en A. El agente puede listar opciones antes de responder y a veces falla el primer intento con un identificador inventado: ensayar y cortar. (d) depende solo del prompt del agente: incluirlo solo si en el ensayo se niega |

Narración:

> The same rules follow you into Rovo chat. The Fairview agent has three actions: suggest evidence, get a person summary, and get review themes. Each one checks your permissions in the backend. It answers with evidence and words, and it is instructed never to score, rank, or reveal a peer. Fairview: fair reviews, grounded in real work. Install it from the link below.

### Qué no decir ni enseñar

- La review `Demo (simulated)`.
- Correos o invitaciones (D-01) o clientes (D-13).
- La vista del manager (D-04): el manager se elige a mano, pero su vista no se ha probado en el site con una segunda cuenta.
- Bitbucket pull requests y Goals como evidencia: **sin comprobar en el site** (D-08). Solo se mencionan si el ensayo los muestra.
- Fechas exactas de colaboración en páginas y objetivos: la asignación sale entera de Teamwork Graph, pero de las páginas usa sus fechas de creación y modificación, y los objetivos no se filtran por periodo (D-10).
- `My results` y la página de respuestas con URL (FV-8): probadas en `david-dev`, pero no están en el guion.
- Insights entre periodos (FV-9): existe, pero queda fuera del guion; sus temas están sin probar en el site.
- Ningún `accountId` en pantalla, URL, consola o herramientas de desarrollo.

### Comprobaciones del ensayo

- [ ] Las tres acciones del agente devuelven datos (en W12 solo se vieron sin datos).
- [ ] Las sugerencias peer muestran trabajo de la persona evaluada.
- [ ] `Summary by Rovo` aparece en B tras cerrarla; anotar cuánto tarda.
- [ ] Temas, heatmap y calibración visibles con los datos de B.
- [ ] Ninguna respuesta de Rovo contiene notas, rankings ni autores.
- [ ] Vídeo final de menos de 5 minutos.
