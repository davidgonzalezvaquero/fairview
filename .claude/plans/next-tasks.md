# Tareas siguientes

Estado de partida (2026-12-01): rama `feat/fairview-mvp`, commit `7f48fcf` subido, `david-dev` en la versión 12.10.0. Pendientes generales en `docs/SLICES.md` («Pendiente»).

Cerradas: A (Share y URL del detalle), B (agente Rovo y prompts), C (Review rules) y D (aspecto), salvo el icono de la app (tarea I).

**Empieza por la tarea E.** Entrega: 2026-12-22 12:00 PST.

## Reglas comunes

- Lee `CLAUDE.md`, `AGENTS.md` y tu sección. Ante dudas, primero Confluence (página 3964929).
- No uses `git add -A`, `git checkout` ni `git stash`. Comitea solo tus rutas, sin líneas de atribución; push solo si el usuario lo pide. Actualiza en `docs/SLICES.md` solo tu punto.
- Antes de terminar: `npm run validate` y `forge lint`.
- **Deploy:** nunca sin confirmación. `forge deploy -e david-dev`. No lances ni cierres reviews de prueba sin permiso (`Q4 check-in (simulated)` se queda abierta).
- App en el site: `https://one-atlas-aklz.atlassian.net/apps/4690d5ae-3452-48fc-8be5-7114378b9b75` (instalación solo en Jira). La app corre en un `Frame`; en el menú nativo, las entradas no seleccionadas son botones.
- Agente Rovo: el buscador del panel no lo lista; `Ask Rovo` → desplegable → `Browse agents` → `All agents` → `Fairview`.
- Frontend: `npm run build:frontend`. `cssMap` en el mismo fichero, tokens ADS, componentes de ~100 líneas. `@atlaskit/icon/core/*` es CommonJS: envuélvelo con `atlaskitIcon` (`features/reviewWizard/components/atlaskitIcon.ts`) o la app se queda en blanco; `validate` no lo detecta.
- Los hooks piden datos antes de la primera edición de cada fichero: dalos y reintenta. Si bloquea una edición, comprueba cuál entró.

## E. Ver todos los equipos al crear una review

**Hecha (2026-12-01), opción A:** consulta persistida `b859d83d-3381-451b-836f-cb26fe862e05` (D-06), equipos y miembros paginados; en `david-dev` 12.11.0 el paso People muestra los 23. Sin verificar: otro site o entorno, HR admin que no sea administrador del site, guardar una Draft con equipos ajenos e Insights con equipos que no son del usuario. Pendiente de decidir: la asignación solo lee señales de 30 personas (D-10) y el resto queda sin ellas, sin aviso. Lo que sigue es el análisis original.

**Problema (confirmado en `david-dev`):** el site tiene 23 equipos y el wizard muestra 2, justo los del usuario. `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` usa `atlassianUserInTeams(userId)`. Un HR admin no tiene por qué pertenecer a los equipos que evalúa (requisito del usuario); la Definición pide «selección de equipos (Jira Teams o grupos), con el número de personas», sin esa limitación.

**Lo averiguado en la documentación (2026-12-01):** ninguna consulta curada de Teamwork Graph lista todos los equipos (`atlassianUserInTeams`, `atlassianTeamsBySpace`, `atlassianTeamMembers`; máximo 25 por página). La API REST de Teams dice que Forge no puede usarla. `cypherQuery` directo no está disponible para apps nuevas.

**Siguiente paso, opción A (elegida por el usuario para probar):**

1. Ejecutar en el [Query Builder](https://teamwork-graph.atlassian.com/query-builder), con la sesión del usuario y solo lectura, `MATCH (team:AtlassianTeam) RETURN team` (con `LIMIT`). Comprobar que devuelve los 23 y si filtra por permisos.
2. Si funciona, **pedir permiso** para registrar la consulta persistida de la app (`POST /gateway/api/twg/cypher-queries` o la propia UI) y usarla con `customQuery(queryKey, queryParams, first:)`. API en Preview; una consulta nueva puede tardar un minuto en propagarse. Averiguar si el registro sirve para otros sites donde se instale la app: es imprescindible para el enlace de instalación.
3. Paginar equipos y miembros (hoy `first: 25` sin paginar).
4. Revisar efectos: nombres de equipo en Insights (`insight/infrastructure/teamworkGraphTeamNameReader.ts` usa la misma consulta), límites de la asignación (30 usuarios, `docs/DECISIONS.md` D-10) y que otro HR admin pueda editar un borrador ajeno.

**Alternativa si A falla:** B, grupos de Jira (la Definición los admite; cambia D-06, hay que verificar qué permiso exige leer miembros y preguntar antes). Equipos vinculados a proyectos queda descartado: deja fuera equipos sin proyecto.

## F. Resto de arreglos del flujo

**Hecha (2026-12-01), dada por cerrada por el usuario.** F1 en la tarea E. F2: `My reviews` para todos (Definición 05), `fc4e43f`. F4: pantalla `Settings` para administradores de Jira y HR admin por defecto = permiso `ADMINISTER` (D-06), `bce016c`. F3: manager elegido a mano y vista del manager en `Insights` (D-04, contrato `contracts/block6-manager.md`), `cbf7d7f`. F5 no se toca. Probado en `david-dev` 12.16.0 como HR admin; sin ver en el site la vista del manager ni `Settings` como usuario que no es administrador (tarea G). Lo que sigue es el análisis original.

El usuario pidió apuntarlos; **no ha decidido cómo resolver F3 y F4**: pregunta antes.

1. **Tope de 25 equipos y 25 miembros** sin aviso: se resuelve dentro de E.
2. **Pantalla en blanco** para quien no es HR ni está en ninguna review (`static/frontend/src/app/App.tsx`: menú vacío, sin sección). Deducido del código, sin ver en el site. Falta el texto: proponerlo y que lo apruebe.
3. **Sin managers (D-04):** la Definición les da Insights de su equipo y los excluye como evaluadores; hoy no ocurre ninguna de las dos. Opciones: documentar el recorte o cambiar D-04 (p. ej. elegir el manager a mano).
4. **Grupo HR admin no configurable en la práctica:** por defecto `administrators`; `setHrGroup` existe sin pantalla. La Definición dice «Grupo de Jira configurado en la app». Decidir: pantalla o recorte documentado.
5. **Responder fuera de la ventana** (antes de `Opens` o después de `Closes` con la review abierta): ya aceptado, no se toca salvo que el usuario lo pida.

Al cambiar algo de esto, revisa los textos de `Review rules` (tabla de D-11).

## G. Verificaciones del flujo (sin autorizar todavía)

- **Cierre automático (FV-5):** crear y lanzar `Auto close check (simulated)` con la ventana terminando ayer y esperar al trigger horario. Aparecerá en `My reviews` de sus participantes.
- **Resumen con el LLM:** responder las 4 preguntas que le faltan al usuario sobre Elena en `Q4 check-in (simulated)` y pulsar `Close review`.
- **Participante sin rol HR:** necesita otra persona que no sea administradora del site.
- **Manager:** no se puede probar en el site mientras D-04 siga así.
- **`Try again` del wizard** y causa del fallo de equipos: no vistos en el site; si falla, buscar `TWG_NOT_PERMITTED` en `forge logs -e david-dev`.
- **Agente Rovo como no HR**, app en ventana estrecha o móvil y popups de `Review rules` tras fijar la altura del `Frame`.

## H. Antes de `production` y cierre

- Restricciones de página de Confluence en Teamwork Graph y site sin instalación previa en Confluence (D-10).
- Enlace de instalación: el usuario lo sacará de la consola de Forge más adelante.
- Datos semilla (D-07), reinstalación desde cero y ensayo (FV-7). El vídeo del concurso lo hace un compañero; como mucho, un vídeo de demo interno.

## I. Icono de la app y del agente

Hoy son genéricos. La [página de marca](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo) nombra `fairview-app-icon` pero no lo tiene adjunto. Falta el SVG (o permiso para dibujarlo con las medidas de la página). En `global:ui` es la propiedad `icon: resource:<clave>;<fichero>.svg`. **Pide confirmación antes de usarlo.**
