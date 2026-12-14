# Decisiones abiertas

> No resolverlas inventando. Si un slice las necesita, añade un `TODO` en el código con `D-xx` y pregunta al producto antes de continuar. Una decisión puede cerrarse con una respuesta en el comentario de la [Definición](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) o en [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26).

| ID | Decisión | Bloquea | Estado |
| --- | --- | --- | --- |
| D-01 | **Invitaciones al lanzar:** ¿cómo se envían (notificación Jira, enlace copiado, otro mecanismo) y con qué texto? La Definición dice solo "se envían las invitaciones". | FV-2 | Cerrada (2026-11-30): sin correo; las tareas aparecen en My reviews. Recorte respecto a la Definición |
| D-02 | **Cierre automático en `windowCloses`:** `scheduledTrigger` (sin contexto de usuario) vs evento con contexto e impersonación explícita. | FV-5 | Cerrada (2026-11-28): `scheduledTrigger` horario que cierra por fecha |
| D-03 | **Calibración vs anonimato:** la pantalla de Open/Closed incluye "calibración de evaluadores (solo HR admin)", pero las respuestas de compañeros son anónimas. ¿Qué se muestra exactamente al HR sin revelar autores? | FV-5, FV-6 | Cerrada (2026-11-28): anonimato absoluto; la calibración solo muestra agregados |
| D-04 | **Origen de `managerAccountId`:** cerrado como relación `reports-to` de `AtlassianUser` en Teamwork Graph. | FV-1, FV-2 | Cerrada (2026-12-01): HR elige el manager a mano en People de una Draft (ver cuerpo de D-04) |
| D-05 | **Alcance de `View answers`:** la página completa de respuestas por persona está marcada como NICE TO HAVE. ¿Se implementa en el MVP o se sustituye por un panel inline en Insights? | FV-4, FV-5, FV-8 | Cerrada (2026-11-28); sustituida por D-19 (2026-11-30): página completa con URL, breadcrumb y flechas |
| D-06 | **Grupo HR y origen de equipos:** grupo HR configurable por administradores del sitio (FV-0); origen de equipos cerrado como Jira Teams de Teamwork Graph. | — | Cerrada |
| D-07 | **Datos semilla:** qué usuarios, equipos, work items, páginas, PRs, objetivos y fechas se crearán para que la asignación y las evidencias sean creíbles. Plan en [`SEED_DATA.md`](SEED_DATA.md). | FV-1, FV-7 | En diseño (2026-12-08): datos de ejemplo dentro de la app, opción B, solo botón (no al instalar); ver «D-07 — Datos de ejemplo dentro de la app» |
| D-08 | **Rovo:** prompts definitivos de sugerencia/resumen, acciones a registrar y compatibilidad multi-producto necesaria para que el agente vea Jira + Confluence + Bitbucket + Goals. | FV-3, FV-4, FV-6 | Parcial (2026-11-29): `rovo:agent` + módulos `action`; Forge LLM aceptado bajo la etiqueta «by Rovo» en sugerencias y resúmenes, con su coste y la versión major. Prompts aprobados el 2026-12-01. Pendiente: viabilidad de Bitbucket y Goals |
| D-09 | **Plantilla de preguntas:** la Definición pide 5 competencias pero no las nombra. Confirmadas por el usuario: `Execution`, `Delivery`, `Collaboration`, `Communication`, `Ownership`. Revisada el 2026-12-10: competencia y pregunta van separadas, Insights agrupa por competencia y HR admin puede crear competencias (ver «D-09» abajo). | FV-1 | Cerrada (2026-12-10) |
| D-10 | **Señales de colaboración (asignación de FV-2):** de dónde se leen y qué cuenta dentro del periodo. | FV-2 | Parcial (2026-11-30): incidencias y comentarios de Jira y objetivos desde consultas curadas de Teamwork Graph; páginas con CQL de Confluence. Sin pasos manuales del evaluador. Pendiente: páginas coeditadas en Teamwork Graph; los objetivos no se filtran por periodo |
| D-11 | **Contenido del acordeón `Review rules`:** la Definición y los wireframes solo muestran el título, cerrado. Textos aprobados por el usuario; **hay que revisarlos si cambia alguna regla** (ver «D-11» abajo). | FV-1 | Cerrada (2026-12-01) |
| D-12 | **Peers en el detalle de la review:** qué ve RRHH sobre los evaluadores asignados en Draft, Open y Closed. | FV-2, FV-5 | Cerrada (2026-11-29) |
| D-13 | **Proyectos, cliente y señal de contexto:** qué es un proyecto o cliente, qué hace su filtro y cuándo salta la señal del heatmap. | FV-5, FV-6 | Cerrada (2026-11-30) |
| D-14 | **Forma de la calibración:** el wireframe 04 muestra nombres de revisor con su media, incompatible con D-03. | FV-5 | Cerrada (2026-11-30) |
| D-15 | **Fórmulas de Insights:** KPIs, `Evidence` por persona, gap global, ámbito de temas y bandas de color. | FV-5 | Cerrada (2026-11-30) |
| D-16 | **Generación de resúmenes y temas:** cuándo se generan, si se persisten y bajo qué etiqueta (el trigger no tiene usuario para leer nombres). | FV-5, FV-6 | Cerrada (2026-11-30) |
| D-17 | **Textos de FV-5 sin definir:** datos ocultos, recuento de evidencia, modal de cierre, columna `Self-review` y estados de carga y error. | FV-5, FV-6 | Cerrada (2026-11-30) |
| D-18 | **Insights entre periodos:** fórmulas, periodo anterior, tendencia de temas, anonimato por diferencia y textos que la Definición no recoge. | FV-9 | Cerrada (2026-11-30) |
| D-19 | **FV-8:** recuento de `evidence items`, URL de la página de respuestas, flechas y textos que la Definición no recoge. | FV-8 | Cerrada (2026-11-30) |
| D-20 | **Punto de acceso:** `global:ui` en lugar de `global:fullPage`. | FV-0, FV-7 | Cerrada (2026-12-01) |
| D-21 | **Preguntas sugeridas por Rovo:** la Definición no incluye redactar preguntas entre lo que hace la IA. | FV-10 | Cerrada (2026-12-10) |

## Decisiones cerradas

### D-11 — Textos de `Review rules` (2026-12-01)

Aprobados por el usuario; no proceden de la Definición (solo da el título) ni de los wireframes. Están en [`reviewRulesTopics.ts`](../static/frontend/src/features/reviewWizard/components/reviewRulesTopics.ts).

Presentación elegida por el usuario (2026-12-01): acordeón cerrado por defecto con cuatro titulares (`Who reviews whom`, `Anonymity`, `Evidence and AI`, `Timeline`), cada uno con un icono del tema a la izquierda y, a la derecha, un botón de solo icono (información en contorno) que abre su popup.

**Revisarlos siempre que cambie algo de lo que afirman.** Un cambio así incluye actualizar el texto (con aprobación del usuario) o confirmar que sigue siendo cierto:

| El texto afirma | Se revisa si cambia |
| --- | --- |
| Autoevaluación y hasta 3 compañeros según la colaboración del periodo | La asignación (`src/assignment`, D-10) |
| Máximo 3 evaluaciones a compañeros por persona | El límite de carga |
| En Draft RRHH ve y quita compañeros, no añade | D-12 o la edición de la Draft |
| `Peer A/B/C`, nunca con nombre | D-03 o las etiquetas |
| El manager nunca evalúa como compañero | La elección del manager (D-04) o `assignPeers` |
| Resultados de compañeros solo con 3 de 3; con menos de 3 asignados no hay | El umbral (`listPeerEligibleReviewees`) |
| Los managers ven los resultados de sus reportes, con las mismas reglas | El alcance del rol `MANAGER` en insights (D-04) |
| Equipos y spaces con 3 personas o más | El umbral de agregados (D-15, D-18) |
| Evidencia obligatoria en 1 y 5 de compañeros; opcional en Self | La validación de evidencias |
| Rovo sugiere y resume; no puntúa ni ordena | El agente o los prompts (D-08) |
| Draft → Open → Closed; nada editable tras lanzar | Los estados |
| Cierre automático o `Close review`; cada persona ve sus resultados | D-02, `Close review` o My results (D-19) |

El texto no menciona las invitaciones (no se envían, D-01): si cambia, valorar añadirlo.

### D-21 — Preguntas sugeridas por Rovo (FV-10, 2026-12-10)

Decisión del usuario; amplía la tabla «Role of AI» de la Definición, que no recoge redactar preguntas. Se registra aquí y no se cambia Confluence.

- En el paso Questions del wizard, HR admin describe en un texto qué quiere medir y Rovo (Forge LLM) propone 5, 8 o 10 preguntas con texto de ayuda y competencia. HR marca las que quiere y las añade al final de la lista o la reemplaza (con confirmación). Puede pedir cambios en lenguaje natural hasta 5 veces; las ya elegidas se conservan y no se repiten.
- **Se mantiene la plantilla** de 5 competencias como punto de partida. La lista pasa a un formato compacto: una fila por pregunta (número, texto, competencia, subir, bajar, Edit, Remove); Edit abre los campos de siempre. (Acciones de fila sustituidas el 2026-12-10 por `Edit` y menú `…`, «Sistema visual común», P-2.)
- **Se permiten competencias nuevas**; se marcan con `New competency` (calculado en backend con `competencyKey`) porque no se comparan con periodos anteriores.
- No se guarda ni el texto ni qué preguntas vinieron de Rovo. Al LLM solo llegan el texto de HR, los cambios, las preguntas ya elegidas y las competencias existentes; nunca personas, equipos ni respuestas. Los logs solo llevan un código.
- Rovo no puntúa: la escala sigue fija en 1–5 y el backend descarta sugerencias que pidan notas o comparen personas.
- Fuera de alcance: rellenar nombre y fechas de Details desde el texto (fase C de la propuesta), descartada por el usuario.
- Datos de ejemplo: siguen usando las preguntas de la plantilla.
- Coste: no hay tope de llamadas en servidor; el límite de 5 cambios es de la UI. Se acepta porque solo HR admin puede llamar, cada llamada está acotada (3000 tokens, 20 s) y nunca se llama al cargar (revisión de seguridad, 2026-12-10).
  - El tope era de 1500 tokens y se subió a 3000 el 2026-12-12: en david-dev las respuestas se cortaban (`max_tokens`), sobre todo al refinar o pedir 10, y el asistente mostraba «Rovo couldn't draft questions». Los intentos correctos gastaban entre 766 y 2103 tokens; el texto visible es bastante menor.
- `Review rules` (D-11): se añade «Rovo can suggest review questions. HR admins choose and edit them.» en «Evidence and AI». Aprobado por el usuario (2026-12-10).
- Especificación y maquetas: https://claude.ai/artifact/6S9EX1vEocKvKcdrFMFVpS

### D-20 — Acceso por `global:ui` (2026-12-01)

Decisión del usuario. La app se abre desde el selector de apps; `global:fullPage` se retira. Como `global:ui` solo admite UI Kit, el menú es el nativo de Atlassian (`static/shell`, con las entradas que el backend permite al rol) y la Custom UI corre en un `Frame`, con una ruta por sección. La Definición no lo describe (sección 08 habla de «página completa en Jira») y el usuario decidió no anotarlo allí. Pendiente de comprobar: que se pueda instalar con enlace desde `production`.

### D-19 — My results y página de respuestas (FV-8, 2026-11-30)

El usuario autorizó empezar FV-8 sin haber cerrado FV-0…FV-7 y decidió: `evidence items` suma las evidencias de la autoevaluación y las de compañeros (estas solo con 3 de 3, solo la cifra, D-03); la página de respuestas tiene URL real con `view.createHistory` y sustituye al panel de D-05. Aceptó como provisionales, sin respaldo en la Definición ni en los wireframes, los textos y reglas de [`contracts/block5.md`](../.claude/plans/contracts/block5.md). Después de verlo en el site decidió que `Context` del resumen no se muestre en My results: sale de la señal de proyecto, que se calcula con notas de compañeros (D-03).

### D-18 — Insights entre periodos (FV-9, 2026-11-30)

El usuario aceptó las quince propuestas (Q1–Q15) de [`contracts/block4.md`](../.claude/plans/contracts/block4.md) y autorizó empezar FV-9 sin haber cerrado FV-0…FV-7. No proceden de la Definición ni de los wireframes (no hay wireframe de esta pantalla). Resumen: fórmulas de D-15 por review; «periodo anterior» = la review cerrada mostrada anterior; el gap exige 3 personas; temas solo de las dos últimas reviews, sin persistir, con tendencia a ±10 puntos; se acepta la resta entre equipos y las medias 5,0/1,0 mientras exista `View answers`; textos en inglés provisionales; la app vuelve a abrir en `Insights`. Cabeceras de tabla `Competency`, `Team`, `Review` y `Period`, confirmadas por el usuario el 2026-11-30.

> **2026-12-10, frases de resumen de Rovo en Insights: probadas y retiradas (decisión del usuario).** Se implementaron y probaron en aklz frases de Forge LLM guardadas bajo los KPIs y gráficos (commit 7596426). Al verlas, el usuario las descartó: no aportaban nada que el gráfico no dijera ya y no le gustó cómo quedaban. Se quitaron enteras (backend, tabla, frontend y el cambio de texto de D-11). Se conserva el cambio por competencia «3.0 ↑ 0.1» junto a cada mini gráfico, calculado en backend sin IA (wireframe v2, bloque 06).

### D-03 — Anonimato absoluto de evaluaciones peer

A ningún evaluador —incluido HR admin y manager— se le puede decir qué personas escribieron una evaluación de compañero. Es una regla absoluta: ningún resolver, DTO, log de UI, export ni pantalla puede incluir el `accountId` (ni otro identificador equivalente) del autor de una respuesta peer. Las respuestas peer se identifican solo con etiquetas estables `Peer A/B/C` generadas en backend. La calibración de evaluadores, cuando se implemente en FV-5/FV-6, solo puede mostrar agregados, nunca autores.

### D-04 — Manager desde Teamwork Graph

> **2026-12-01, decisión del usuario (sustituye lo anterior):** el manager se elige a mano en la pestaña People de una Draft (solo HR admin), entre los usuarios del site; se puede quitar. Detalle en [`contracts/block6-manager.md`](../.claude/plans/contracts/block6-manager.md). Reglas: nadie es su propio manager; el manager nunca es compañero evaluador de esa persona (si lo era, se recalcula toda la asignación y se avisa); re-guardar la Draft en el wizard conserva los managers. El rol de manager solo cuenta con reviews que no estén en Draft. Un manager ve en `Insights` el bloque `Reviews with your team` (Open y Closed) y, al abrir una, solo sus reportes, sin calibración (rutas `/insights/reviews/<id>` y `/insights/reviews/<id>/people/<personKey>`). Textos aprobados por el usuario: `Select a manager`, `Reviews with your team`, `A person can't be their own manager.`, `Peers were reassigned because the manager was one of them.`, la miga `Insights` > review y los errores `Unable to save the manager`, `Unable to load your team reviews` y `Unable to load insights`; con ellos, las dos frases nuevas de `Review rules` (D-11). Una review con un HR admin que además es manager le da su alcance de HR. `accountId` del candidato a manager solo viaja en `searchUsers` y `setManager`. Sin verificar en el site: la vista del manager (necesita una segunda cuenta y una review lanzada).

> **2026-12-02, a petición del usuario (selector de manager):** la pestaña People carga una vez, al abrirse, los primeros usuarios del site (hasta 100, activos y de tipo `atlassian`, ordenados por nombre) y todas las filas los muestran al abrir el selector, sin escribir. Escribir sigue buscando en Jira. Al elegir, la fila muestra el nombre al momento y solo esa fila se bloquea mientras se guarda; los guardados van uno tras otro para que una respuesta antigua no pise una elección más reciente. El menú se abre hacia arriba si no cabe debajo. Si el site tiene más de 100 personas, las demás se encuentran escribiendo. Detalle técnico en [`contracts/block6-manager.md`](../.claude/plans/contracts/block6-manager.md).

> Revisada el 2026-11-28 (spike S1): no se encontró la relación `reports-to` en el catálogo de Teamwork Graph. En el MVP el manager queda sin resolver y no se registra ninguna consulta. El texto siguiente es la decisión original.

El `managerAccountId` de cada participante se obtiene de la relación `reports-to` de `AtlassianUser` en Teamwork Graph. No se añade un campo de usuario, no se pide selección manual en el wizard y no se inventa un estado nuevo. Si un usuario no tiene manager en el grafo, el campo queda sin resolver y se documenta en el reporte del slice.

### D-06 — Grupo HR y equipos desde Jira Teams

El rol `HR_ADMIN` se resuelve por pertenencia a un grupo de Jira configurable. Por defecto se usa `administrators`, que es el grupo de administradores del sitio verificado en `one-atlas-aklz` (no `jira-administrators`; este site usa `jira-admins-one-atlas-aklz` para permisos de Jira, pero la Definición dice «administradores del sitio»). Solo los administradores del sitio pueden cambiar el nombre del grupo mediante el resolver `setHrGroup`; la configuración se persiste en Forge SQL y el backend la consulta en cada resolución de identidad. *(Superado el 2026-12-01: ver la nota siguiente; el valor por defecto y la UI cambian.)* El origen canónico de equipos para el paso People es **Jira Teams de Teamwork Graph** (`AtlassianTeam`); los grupos de Jira no se usan como equipos en el MVP.

> **2026-12-01, decisión del usuario:** pantalla `Settings` para que los administradores de Jira decidan quiénes son HR admin; sustituye «La UI de configuración no se inventa». Aprobados el diseño y los textos (`Settings`, `HR admin group`, `Members of this group can create, launch and share reviews and see all insights.`, `Save`, `Settings saved`). Sin pantalla de datos iniciales: la app no los necesita y con sus permisos no puede crear usuarios, equipos ni trabajo; los datos de la demo siguen en D-07.
>
> Cambios respecto al texto original: «administrador de Jira» es quien tiene el permiso global `ADMINISTER` (`/rest/api/3/mypermissions`), no pertenecer al grupo `administrators`, que en sites nuevos no existe (usan `org-admins`, `site-admins` y `jira-admins-{site}`, según la [documentación de grupos por defecto](https://support.atlassian.com/user-management/docs/default-groups-and-permissions/)). Mientras no haya grupo guardado, los administradores de Jira son HR admin; con grupo guardado, solo sus miembros. `setHrGroup` solo guarda grupos que existan. `Settings` aparece en el menú solo a administradores de Jira. Sin verificar en el site: que `groups/picker` y `mypermissions` funcionen con los scopes actuales; el menú no se actualiza hasta recargar tras guardar.
>
> **Actualizada el 2026-12-01, a petición del usuario:** el wizard e Insights muestran todos los equipos del site que ve quien consulta, no solo los suyos (un HR admin no tiene por qué pertenecer a los equipos que evalúa). Las consultas curadas no los listan, así que se usa una consulta persistida de Cypher, `MATCH (team:AtlassianTeam) RETURN team`, registrada con autorización del usuario para la app (`queryKey` `b859d83d-3381-451b-836f-cb26fe862e05`) y ejecutada con `customQuery` como el usuario actual. En el Query Builder devolvió los 23 equipos de `one-atlas-aklz`. Riesgos: API en Preview; la consulta es inmutable; la documentación no dice si la clave sirve en otros sites o entornos.
>
> **2026-12-08, decisión del usuario (surge de D-07):** el selector `HR admin group` pasa a ser múltiple. Incluye una opción fija «Jira administrators», marcada por defecto, que significa «quien tiene el permiso global `ADMINISTER`», sea cual sea su grupo. Además se puede elegir cualquier otro grupo de Jira existente. Es HR admin quien cumple cualquiera de las opciones marcadas. Por qué una opción fija y no los grupos por nombre: en `one-atlas-aklz` los grupos de administración de Jira son `jira-admins-one-atlas-aklz`, `site-admins` y `administrators`, pero los nombres cambian de un site a otro y la API pública no permite listar a quién se concede un permiso global. Sustituye a «Mientras no haya grupo guardado…». Pendiente: aprobar la etiqueta de la opción y del selector, y migrar el grupo único guardado hoy (`hr-group`).

### D-09 — Plantilla de preguntas

> Actualizada el 2026-11-29 con los nombres confirmados por el usuario.

~~La plantilla tiene cinco preguntas, todas rellenas, con el mismo texto en título y competencia.~~ Sustituido el 2026-12-10.

> **Revisada el 2026-12-10 (decisión del usuario).** Con título y competencia iguales, cada pregunta era una sola palabra y cualquier pregunta reescrita aparecía en Insights como una competencia nueva. La Definición ya separa `title`, `helpText` y `competency` en `Question` (sección 07) y habla de «Average peer rating by competency». Desde ahora:
>
> - **Competency** es la categoría y **Question** (`title`) es la frase que se valora. Insights agrupa siempre por competencia: si varias preguntas comparten competencia, se hace la media de todas. Esto aplica a Self vs peers, al heatmap por proyecto y a la comparación entre periodos. Las respuestas de una persona y My results siguen yendo por pregunta, con la competencia encima.
> - **HR admin puede crear competencias** escribiéndolas en el selector del wizard (`CreatableSelect`). No hay pantalla para gestionarlas: una competencia existe mientras alguna pregunta la usa. El resolver `listCompetencies` sugiere primero las de la plantilla y después las ya usadas, por orden alfabético. Se guarda con los espacios normalizados y se agrupa sin distinguir mayúsculas.
> - **Plantilla** (valores reales, no placeholders):
>
>   | Competency | Question | Help text |
>   | --- | --- | --- |
>   | Execution | Plans and completes their work with the expected quality. | Think about how work was broken down, estimated and finished in the period. |
>   | Delivery | Delivers what they commit to, on time. | Think about commitments, deadlines and how scope changes were handled. |
>   | Collaboration | Works with others to reach shared goals. | Think about shared work items, reviews and help given to the team. |
>   | Communication | Shares information and context clearly and on time. | Think about comments, pages and updates others relied on. |
>   | Ownership | Takes responsibility for outcomes and follows problems through. | Think about issues they picked up, unblocked or saw to the end. |
>
> - Las preguntas que se añaden con `+ Add question` empiezan vacías, con placeholders `e.g. Delivers what they commit to, on time.` y `e.g. Think about commitments, deadlines and scope changes.`
> - Los datos de prueba añaden una sexta pregunta de `Collaboration` («Gives useful and timely feedback on others' work.») para que se vea la media de dos preguntas en una competencia.
> - Riesgo aceptado: una errata crea una competencia nueva. Renombrar o fusionar competencias queda fuera.
>
> No cambia ninguna regla de D-11.

El backend sigue sin persistir filas vacías.

### D-12 — Peers en el detalle de la review

Cerrada el 2026-11-29. Sustituye lo anterior sobre etiquetas y motivos en el detalle de la review.

- En Draft, RRHH ve el nombre real y el motivo de cada evaluador asignado, sin etiqueta A/B/C y en orden alfabético por nombre. Nunca el `accountId`.
- En Open y Closed no se envían nombres, motivos, etiquetas ni `assignmentId`: solo el recuento `x of 3` (enviadas sobre asignaciones peer no retiradas), calculado en backend.
- Las respuestas de compañeros se identifican con `Peer A/B/C` (D-03). Ningún DTO junta un nombre o `assignmentId` de la lista Draft con una etiqueta `Peer`.
- FV-5 no debe exponer `assignmentId` junto a respuestas.
- Limitación aceptada: un administrador que participa en la review ve quién le evaluará.

Las etiquetas A/B/C no son reproducibles: `assignPeers` las baraja con un generador criptográfico, sin relación con `reviewId`, `revieweeId` ni la puntuación. Son estables porque `peerLabel` se persiste; un recálculo en Draft puede cambiarlas. La lista Draft se ordena por nombre (desempate por `assignmentId`), nunca por etiqueta ni puntuación.

### Evidencias desde todo el Teamwork Graph (2026-12-12, decisión del usuario)

- Las evidencias deben estar relacionadas con cada pregunta y buscarse por el Teamwork Graph, usando todo lo que ofrezca y sus relaciones: no solo incidencias y comentarios, también Confluence, Loom y el resto.
- Amplía la Definición, que enumera *«work items, pages, PRs, goals»*: Loom (vídeos y reuniones) no está. No se cambia Confluence.
- Scopes añadidos al manifest: `read:graph:video:loom` y `read:graph:meeting:loom` (sin scope, el grafo devuelve vacío sin error). Requiere deploy y actualizar la instalación.
- Instalación en Confluence (usuario, 2026-12-12): la app se vuelve a instalar en Confluence de `one-atlas-aklz` (`david-dev`, versión 13), junto a la de Jira. Revisa la idea de quitarla (D-08, 2026-12-01). `one-atlas-odqd` queda en la versión 12 y no se usa para pruebas.
- Pendiente: diseño de la recogida única y de la elección por pregunta, tipo de evidencia para Loom y textos nuevos de pantalla. Revisar `Review rules` (D-11) al implementarlo.

### D-08 — Rovo y evidencias (parcial, 2026-11-29)

Confirmado por el usuario:

- Forge LLM (modelo Claude) se usa bajo la etiqueta «by Rovo» en los resúmenes y también en las sugerencias, donde elige y ordena evidencias por pregunta. Se acepta el coste y la versión major con aprobación del admin. El LLM nunca puntúa ni ordena personas.
- El panel **Suggested by Rovo** debe sugerir desde las cuatro fuentes: Jira, Confluence, Bitbucket PR y Goals. Las evidencias siguen limitadas a `periodFrom..periodTo`.
- **+ Add evidence by link:** los enlaces a Jira o Confluence de este site se verifican contra el periodo y se rechazan si están fuera; los enlaces externos se aceptan sin comprobar la fecha.

Confirmado además (2026-11-29): las sugerencias salen solo de Teamwork Graph, sin llamadas de búsqueda a Jira ni Confluence; Confluence usa `atlassianUserWorkQuery` si una prueba en el site lo confirma. Excepción: un enlace pegado a mano se verifica con una llamada puntual a Jira o Confluence. Se acepta que en Jira solo cuenten las fechas de creación y resolución (TWG no expone la de actualización), así que una incidencia solo actualizada en el periodo no se sugiere.

Revisión de D-10 (2026-11-29): la asignación de compañeros de FV-2 también pasará a Teamwork Graph, en lugar de las búsquedas REST/CQL actuales. Pendiente de la misma prueba en el site: comentarios y páginas coeditadas pueden no ser equivalentes.

Prueba en `david-dev` (2026-11-29): confirmados en Teamwork Graph incidencias, comentarios (con fecha y autor) y páginas de Confluence mediante `atlassianUserWorkQuery`. Sin verificar: fecha de resolución, pull requests y goals. Detalle en [`contracts/block2.md`](../.claude/plans/contracts/block2.md).

Textos y límites del panel de evidencias confirmados el 2026-11-29: sección «Resuelto» de [`contracts/block2.md`](../.claude/plans/contracts/block2.md). No proceden de la Definición ni de los wireframes.

Pendiente: las preguntas abiertas de [`contracts/block2.md`](../.claude/plans/contracts/block2.md) (textos del panel, límites, enlaces no datables, aproximaciones de periodo y evidencia que pueda identificar al autor peer). La viabilidad de Bitbucket y Goals solo está comprobada en documentación ([`spike-d08b.md`](../.claude/plans/contracts/spike-d08b.md)).

Pendiente tras W6 (2026-11-29):

- **D-10:** resuelto en parte el 2026-11-30 (ver «D-10 — Señales desde Teamwork Graph»).
- **D-08:** confirmados por el usuario la etiqueta `Link` para enlaces externos y que los comentarios de Jira cuentan para sugerir incidencias. También los textos `1 item attached` y `A 1 needs evidence.`. La acción de Rovo identifica al usuario por el contexto; `reviewId` y `questionId` son opcionales y, si hay varias opciones, devuelve la lista de sus propias asignaciones (detalle en [`contracts/block2.md`](../.claude/plans/contracts/block2.md)).

> **D-08, enlaces de Confluence (2026-12-01):** un enlace de Confluence pegado a mano se acepta sin comprobar el periodo, como un enlace externo (tipo `LINK`). Decisión del usuario para poder quitar la instalación en Confluence; se aparta de la regla de evidencias solo del periodo. Las páginas sugeridas se siguen verificando, contra Teamwork Graph.

> **Tras las revisiones del 2026-12-01.** Decisiones del usuario: el `Context` del resumen se escribe en una llamada propia al LLM, que recibe solo las señales de proyecto (D-19); la llamada de `Strengths` y `Where to grow` ya no recibe ni señales ni etiquetas `Peer`. La asignación depende de lo que ve quien guarda el borrador, porque todo se lee con sus permisos: dos HR admin pueden obtener compañeros y motivos distintos; se acepta por ahora.
>
> **Revisión pendiente al terminar el desarrollo (pedida por el usuario):** flujo completo, permisos, quiénes son los HR admin y cómo se obtienen equipos y usuarios.
>
> **Sin verificar, antes de `production`:** que Teamwork Graph aplique las restricciones de página de Confluence a quien consulta (títulos en sugerencias y recuentos de coedición); que funcione en un site donde la app nunca estuvo en Confluence; y que un resumen guardado antes del filtro de etiquetas no las contenga.

### D-10 — Señales desde Teamwork Graph (parcial, 2026-11-30)

> Actualizada el 2026-12-01, por decisión del usuario de leer todo de Teamwork Graph: las páginas coeditadas salen de `atlassianUserWorkQuery` (páginas creadas antes del fin del periodo y modificadas desde su inicio; 4 páginas de 25 elementos por usuario), ya no de CQL. Probado en `david-dev` que el grafo devuelve páginas de otros usuarios sin la app instalada en Confluence, y se desinstaló esa instalación. No está verificado qué cuenta el grafo como «trabajo» de una persona en una página.

Prueba en `david-dev` (2026-11-30) con esta app: `atlassianUserAssignedJiraWorkItems` y `atlassianUserReportedJiraWorkItems` devuelven incidencias recientes de **otros** usuarios (el 100 % de las que tiene Jira). Las incidencias antiguas de ejemplo no están indexadas (aceptado).

- Incidencias compartidas y comentarios cruzados salen solo de Teamwork Graph (`jiraWorkItemComments` para los comentarios). Páginas (CQL) y objetivos no cambian.
- **Incidencia compartida:** los dos son responsable o informador (está en las consultas `assigned` o `reported` de ambos).
- **Comentario cruzado:** comentario de uno, dentro del periodo, en una incidencia del otro.
- **Periodo:** Teamwork Graph no expone la fecha de actualización, así que se aplica la regla de las evidencias (D-08): una incidencia cuenta si `createdAt` o `resolvedAt` cae en `periodFrom..periodTo`, o si tiene en el periodo un comentario de alguno de los dos usuarios.
- **Límites por cálculo:** 30 usuarios; 2 páginas de 25 por usuario y consulta; comentarios de 40 incidencias (primero las de más usuarios y, después, las más recientes por creación o resolución), 4 páginas de 25 cada una. Una incidencia sin fecha en el periodo y fuera de esas 40 no cuenta.
- Si falla cualquier consulta, el guardado del borrador devuelve error; no se calcula con ceros.

### Textos y reglas de FV-2/FV-3 (2026-11-28)

Confirmados por el usuario; no proceden de la Definición ni de los wireframes. El detalle está en [`contracts/block1.md`](../.claude/plans/contracts/block1.md): motivo de asignación para páginas y objetivos, modal de Launch, retirada del subtítulo sobre emails, botón `Submit`, formulario Self, respuesta permitida con review Open (sin validar la ventana de fechas) y sin edición tras enviar.

### Reglas y textos del 2026-11-30

Confirmados por el usuario; no proceden de la Definición ni de los wireframes.

- **FV-5 y evidencias de compañeros (D-03):** no se muestran una a una; solo cuántas respuestas las llevan. Resuelve la pregunta 7 de [`contracts/block2.md`](../.claude/plans/contracts/block2.md).
- **Sugerencias (D-08):** se eligen solo por título.
- **Etiqueta de fallback (D-08):** si el LLM no elige las sugerencias (caído, lento, salida inválida o vacía, o nombres ilegibles), `SuggestEvidenceResponse.selectedByRovo` es `false` y el panel muestra la etiqueta neutra `Recent activity` y la frase `<Nombre>'s recent work between <from> and <to>. Tick what supports your rating. Open any item to check it.` (Self: `Your recent work between …`). Sustituye el punto 3 de «Resuelto» en `block2.md`. La evidencia adjuntada desde el panel conserva `suggestedByRovo`.
- **Confirmación de Submit:** modal con título `Submit review?`, cuerpo `You can't edit your answers after submitting.` y botones `Cancel` y `Submit`.
- **Acción Rovo con identificadores no propios:** si no corresponden a nada del actor (inexistentes, inventados o ajenos) se ignoran todos y se devuelve la lista de sus asignaciones pendientes, aunque solo haya una opción. La respuesta es la misma para un id inexistente y para uno ajeno. Sin nada pendiente, `NOT_FOUND`; sin actor, `FORBIDDEN`. Los resolvers de la UI no cambian.
- **Textos y prompts actuales:** se aceptan provisionalmente y se irán revisando. D-08 sigue abierta.

> **D-08, prompts (2026-12-01).** El usuario aprobó el prompt y las preguntas sugeridas del agente (`manifest.yml`); los prompts internos de resúmenes, temas y sugerencias quedan como estaban. El anterior rechazaba su propia pregunta sobre proyectos por contener «ratings», contra la Definición (señalar posibles problemas de contexto). La pregunta sugerida ya no dice «client» (D-13).

### FV-5 y FV-6b (2026-11-30)

Confirmado por el usuario y contrastado con la Definición el 2026-11-30. Rellena lo que la Definición no define. Detalle en [`contracts/block3.md`](../.claude/plans/contracts/block3.md).

- **D-02, hora de cierre:** la review se cierra cuando ha pasado el día de `windowCloses`, en UTC.
- **D-13:** proyecto = proyecto Jira con incidencias del periodo, sin cliente; el filtro limita a sus miembros; señal si más de la mitad de los miembros elegibles tiene media peer menor que 3, `Low evidence` si menos del 50 %. Si el 15 de diciembre no funciona, se quitan el heatmap y el filtro de proyecto.
- **D-14:** calibración agrupada por equipo del revisor (mínimo 3, con supresión complementaria), sin nombres ni `Pattern`. Revisada (W12): solo se envía con la review en Closed, porque en Open comparar dos lecturas permitía atribuir respuestas peer (D-03). Se desvía de la Definición, que la pide en Open y Closed; riesgo menor aceptado: con grupos muy pequeños, una sola lectura podría acotar notas. Anotado en la Definición el 2026-11-30. Segunda revisión (2026-11-30, decisión del usuario): la calibración muestra solo participación por equipo del revisor (equipo, número de revisores y evaluaciones peer enviadas sobre esperadas). Se eliminan la media otorgada, la comparación con otros revisores y el porcentaje con evidencia en toda la cadena. Motivo: filtraban el anonimato (D-03), porque con una sola lectura en Closed un equipo con media 5,0 o 1,0 permite atribuir una etiqueta `Peer`. Con esto desaparece el riesgo de acotar notas aceptado arriba. Se mantienen: solo HR admin, solo en Closed y mínimo 3 revisores con supresión complementaria. Anotada en la Definición el 2026-11-30.
- **D-15:** se aceptan las fórmulas, el ámbito de temas y las bandas de la tabla D-15 de `block3.md`.
- **D-16:** los resúmenes se generan al cerrar la review, como pide la Definición (encolados; los nombres para redactar se leen como app, sin comprobar todavía), y no hay resumen sin 3 de 3. Los temas se recalculan en cada visita, sin persistir, y se etiquetan «by Rovo». **Revisado (2026-12-02, usuario):** los temas solo se muestran con la review en Closed. Se generan una vez por review sobre todas sus personas en la primera visita y se guardan en `review_themes`; los filtros de equipo y proyecto solo cuentan las menciones de su ámbito (mínimo 3 personas) y no llaman al LLM. Los de Insights entre periodos se guardan en `cross_period_themes` por reviews y personas enviadas. Motivo: gasto del LLM y temas distintos en cada visita. La Definición no dice si los temas se guardan; solo `PersonSummary` está en su modelo de datos.
- **D-17:** se aceptan como provisionales los textos propuestos en `block3.md`.
- **HR evaluado:** un HR admin puede ver las respuestas peer anónimas sobre sí mismo.
- **(Sustituida por D-19) Panel `View answers`:** solo `Back to insights`, sin breadcrumb ni flechas. Muestra el comentario y las evidencias clicables de la autoevaluación; en compañeros, el comentario y cuántas respuestas llevan evidencia.
- **Colores:** mandan las reglas, el tema y los estilos de Atlaskit (componentes y tokens ADS, self ámbar y peers teal como en `AGENTS.md`). No se copia del wireframe 05 el color por nota.
- **Colores de marca en gráficos — revisada (usuario, 2026-12-05):** sustituye a la de abajo. Los gráficos usan los hex de marca del bloque 10 de [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora), no tokens ADS: Self Amber `#F4A62A` (texto Amber 700 `#9A5A00`), Fair Teal `#109A90` (texto Teal 700 `#0B7A74`), Teal 300 `#7FD1C9` y `#DDF3F1` para rellenos claros, periodos anteriores y heatmap (`Clearly lower` / `Slightly lower`; `#F1F2F4` para `Similar or higher`), Rovo Violet `#6B5BD2` solo para IA, Ink `#172038` para texto dentro de los gráficos. Nunca rojo ni verde en gráficos. Los hex viven en un único módulo de paleta de gráficos; el resto de la UI (botones, enlaces, pestañas, badges, lozenges, mensajes) sigue con tokens ADS. Excepción a la regla «colores de tokens ADS» de `CLAUDE.md`, solo para gráficos, logo e ilustraciones. Referencia visual en [`docs/wireframes/v2`](wireframes/v2/README.md). Implementado en `897f8f7` y `90b1e40` (paleta en `static/frontend/src/components/chartTokens.ts`).
  - **Respuestas del usuario (2026-12-05):** hex para cualquier gráfico y tokens para el resto; los contenedores de Rovo usan los tokens de IA de ADS (sustituido el 2026-12-10 por «Sistema visual común», P-1) y el violeta solo en el icono y en elementos de gráfico; en `Pending reviews` se deja el texto actual del mensaje de review cerrada (bloque 07), no el aviso de la imagen; el icono va como `icon` del manifest en `global:ui` y en el agente Rovo.
  - **Pendiente de confirmar:** cómo aplicar «el logo funciona como leyenda de todos los gráficos» (hoy: mismos colores en logo y leyendas, sin dibujar el logo) y si el nombre *fairview* en Outfit SemiBold se usa en algún sitio de la app (el título lo pinta Jira desde el manifest). Textos de los tooltips y de las frases bajo los gráficos de Insights generales, propuestos por el implementador. Etiqueta `Completion` en Insights generales frente a `Reviews completed` en una review.
  - **Para el riesgo aceptado de abajo (2026-12-04), pendiente de confirmar:** los nuevos `PeriodKpiView.history` y `CompetencyTrendRowView.selfValues` dan un valor por review. Ocultan con menos de 3 personas, como `values`, pero con filtro de equipo permiten la misma comparación entre filtros que ya se aceptó para `reviewAverage`. Aviso abierto de `security`: con filtro de equipo, la completitud por review da recuentos exactos (`src/insight/domain/services/aggregateReview.ts`); contrastar con la Definición antes de cambiarlo.
- **(Sustituida el 2026-12-05) Colores de marca en gráficos ([Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora), bloque 10; usuario, 2026-12-04):** se siguen usando los tokens ADS más cercanos a la marca (acentos y `color.chart.*` naranja, teal y morado), no los hex de la página de marca. Datos de compañeros en teal; el ámbar, solo para la persona y su autoevaluación. El heatmap de Projects and clients (bandas de D-15 en rojo, amarillo, azul y verde) y los colores de los temas se cambian con el punto 6 (heatmap relativo a la media), no antes. Botón primario y enlaces siguen en azul Jira (bloque 10), aunque la página de marca diga Teal 700.
- **Insights relativos ([Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora), bloque 06; usuario, 2026-12-04):** el heatmap de Projects and clients y el de equipos de Insights generales son relativos a la media: celda = media del grupo − media de la review (o del periodo) en esa columna, a un decimal. Bandas: `Clearly lower` ≤ −0,5 · `Slightly lower` de −0,5 a −0,2 · `Similar or higher` > −0,2. En una review cada persona tiene una sola nota, así que no se puede comparar "con esas mismas personas en otros proyectos": se compara con la media de la review. `Possible context issue` solo si el Overall del proyecto es `Clearly lower`; sustituye la regla de señal de D-13 y las bandas de D-15 del heatmap. Gráficos con Recharts y tokens ADS. Empty state de Draft con la ilustración `fairview-empty-review.svg` del bloque 06. Plan en `.claude/plans/insights-block6.md`.
  - **Provisionales hasta confirmar** (las dudas del plan, sin fuente en Confluence): `LOW_EVIDENCE` se mantiene como en D-13; frases `Peers rate {n} points higher than self-reviews` y `Peers rate the same as self-reviews` junto a la del bloque; `N users hidden: fewer than 3 peer answers` en plural; una review cuenta como "con respuestas" si tiene al menos una evaluación enviada; textos de búsqueda, título del mapa de equipos y textos accesibles propuestos por el implementador; estilo de IA solo en los bloques de temas; estado abierto/cerrado de los contenedores en `localStorage` (por navegador); ordenación por columna en `Ratings by user` como pide el bloque, aunque la pantalla diga *No rankings*, con orden alfabético por defecto; tooltip de `Possible context issue` literal del bloque aunque la regla mire el Overall.
  - **Confirmado por el usuario (2026-12-04):** en Insights generales no se exige un mínimo de datos para que una review cerrada cuente; basta con una evaluación enviada, aunque los KPIs de una review con pocos datos salgan como `—`. Se mantiene la ordenación por columna en `Ratings by user`. El borrado de una Draft no va en transacción: son sentencias fijas, cada una con guarda `status = 'DRAFT'`; si falla a mitad, la review sigue en Draft y basta con reintentar.
  - **Riesgo aceptado, a revisar más adelante (usuario, 2026-12-04):** la media de referencia (`reviewAverage`) cubre todo el alcance del visor sin filtros, y cada celda muestra valor y diferencia. Un manager con 4 personas que filtra un equipo de 3 podría estimar la media de la cuarta comparando con la referencia. No es una regresión: ya era posible comparando filtros de 3 y de 4. Opciones si se revisa: exigir un mínimo de personas fuera del grupo en la referencia, o no mostrar la referencia cuando el filtro deja fuera a menos de 3. Origen: revisión de `security` sobre `getInsights.ts` y `aggregateAcrossReviews.ts`. Aviso menor de la misma revisión: `sqlSubmissionPresenceReader.ts` cuenta entregas de toda la review, no solo del alcance del visor (solo decide si la review entra).
- **Propuestas de mejora 01, 04 y 05 ([Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora); usuario, 2026-12-05):**
  - **Grupo Admin:** aparece si la persona tiene alguna entrada de administración, no solo para HR admin: HR ve Insights, Performance reviews y Settings (si además es administrador de Jira); un manager solo Insights (D-04); un administrador de Jira solo Settings.
  - **Progreso de compañeros con menos de 3:** en People de una review Open o Closed no se muestra el progreso (`1 of 1`) de quien tiene menos de 3 compañeros; sale `—` y el aviso de pocos compañeros. Con el progreso, HR, que vio los nombres en Draft (D-12), podía deducir qué compañero concreto había enviado (D-03).
  - **Cierre el último día:** cerrar el mismo día de `windowCloses` (UTC) ya no cuenta como cierre anticipado ni muestra el aviso.
  - **`Complete`:** se muestra cuando la autoevaluación y todas las evaluaciones de compañeros asignadas están enviadas, con un mínimo de 3 (también 4 de 4).
- **(Sustituida el 2026-12-01 por el cuerpo de D-04) D-04:** los permisos de manager se implementan y prueban solo en backend, sin pantalla.
- **Resumen pendiente o fallido:** no se muestra el bloque `Summary by Rovo`, sin texto inventado.
- **Temas:** spinner sin texto mientras cargan; si fallan, se oculta el bloque.
- **Reintentos de resúmenes:** hasta 24 horas.
- **Comentario propio en el panel:** `Self: “…”`, texto provisional.
- **Señal de contexto:** la Definición la asigna a Rovo. La calcula el backend con la regla de D-13 y el agente la comunica en su acción; el LLM no decide.
- **People en Open/Closed:** la Definición pide también la columna `Peers`; se mantiene D-12 (sin nombres) y entra `Self-review`.
- **Desviaciones conocidas de la Definición:** lista al día (2026-12-08) en [PENDIENTE.md](PENDIENTE.md) §3. Pendiente anotarlas en la Definición.
- **Invitaciones (D-01):** probada la notificación de Jira en david-dev. Entrega (204), pero solo ligada a una incidencia y el cuerpo de texto enviado no apareció en el correo. El usuario decide no enviar correos.

### Revisión de defectos del 2026-12-08 (propuestas, pendientes de confirmar)

- **personKey sin secreto:** `sha256PersonKeyProvider` calcula `sha256(reviewId:accountId)` sin secreto, así que quien conozca un `accountId` puede calcular su `personKey`. Se propone aceptarlo como riesgo: la `personKey` solo identifica a la persona evaluada y siempre viaja junto a su nombre (`PersonRatingRowView`, `PersonAnswersView`, People en Draft, URL de la página de respuestas); nunca va junto a una respuesta de compañero, así que no afecta a D-03. Cambiarla a HMAC con secreto por instalación obligaría a hacer asíncrono el puerto `PersonKeyProvider` (siete puntos de uso) y a guardar el secreto en `app_config`, y rompería los enlaces ya copiados a páginas de respuestas.
- **`Next` y `Submit` bloqueados en el formulario:** siguen con `isDisabled`, sin foco ni `aria-describedby`, porque la Definición pide que Next se vea bloqueado con nota 1 o 5 sin evidencias. Desde el 2026-12-08 el aviso de evidencia se anuncia al elegir la nota (`EvidenceStatus.tsx`), así que quien usa un lector de pantalla oye el motivo. La alternativa (`aria-disabled` con el botón activo y estilo propio) se aparta de ADS.

### D-07 — Datos de ejemplo dentro de la app (2026-12-08, opción B)

**Fuente:** la Definición solo dice «funciona con los datos semilla y se puede mostrar en la demo»; no dice quién los crea ni dónde. Choca con «las notas son siempre de personas» y con `DEMO.md` («no se inventan respuestas»), salvo que los datos queden marcados como ejemplo y separados de lo real.

**Decidido por el usuario:**

- **Opción B:** sección *Sample data* en `Settings` con `Add sample data` y `Remove sample data`. Reabre la nota del 2026-12-01 («Sin pantalla de datos iniciales»). Por qué: un jurado o un cliente que instale la app en su site, con otros usuarios, tiene que ver Insights, respuestas, resumen y temas sin montar nada. El vídeo se sigue grabando en nuestro site con respuestas reales (opción A, `DEMO.md`).
- **Relaciones reales:** equipo real del site, elegido por quien carga los datos. La asignación de compañeros pasa por el algoritmo real con señales del Teamwork Graph del periodo (límite de 3, respaldo y motivo legible reales).
- **Evidencias reales:** cada respuesta de ejemplo lleva evidencias reales de la persona evaluada en el periodo, con su URL, de la misma fuente que `suggest-evidence`. **Solo incidencias de Jira**, para no guardar títulos de páginas restringidas (D-10). Nota 1 o 5 solo si la persona tiene al menos una evidencia; si no, notas de 2 a 4.
- **Inventado, y marcado como ejemplo:** las notas y los comentarios. Comentarios de plantilla que citan la evidencia real (p. ej. «Drove MC-64 Newsletter automation setup through to done»). **No** los genera el LLM: la IA no escribe la opinión de un compañero.
- **Manager:** vacío (D-04); HR puede elegirlo luego como en una review normal.
- **Sin sincronización:** foto fija. Nombres y sugerencias de Rovo ya se leen en vivo; fechas relativas al día de carga (periodo: últimos 90 días). Para refrescar, `Remove` + `Add`.

**Propuesta de diseño, sin implementar:**

- Dos reviews: una `Closed` con respuestas de ejemplo (Insights, heatmap, calibración, resumen generado al cerrar, My results) y una `Open` donde quien carga los datos tiene sus tareas reales (formulario con evidencias de Rovo).
- Columna `is_sample` en `reviews`; el resto cuelga por `review_id`. `Remove` borra solo eso con `IN (...)`, sin una consulta por fila. `Add` siempre añade un juego nuevo (ver respuesta 3).
- Aisladas: etiqueta `Sample` en lista y detalle; fuera de Insights generales, My reviews y My results de los demás; sin invitaciones; el agente las excluye o las marca. Revisar los textos de `Review rules` (D-11) si cambia lo que se muestra.
- Permisos en el resolver, como el resto de `Settings`.

**Respuestas del usuario (2026-12-08):**

1. **Quién los carga:** el administrador de Jira, desde la pantalla de administración (`Settings`). HR admin no. Interesa además que se creen **al instalar**: por comprobar, porque el evento de instalación (`avi:forge:installed:app`) corre sin usuario y las consultas al Teamwork Graph de asignación y evidencias van con los permisos de quien las hace (`asUser`). Si no es posible, se queda solo el botón.
2. **Site sin un equipo de 4 o más personas:** aviso en la pantalla de administración. Sin personas ficticias (opción C descartada).
3. **`Add` con datos ya cargados:** añade un juego nuevo; no reemplaza ni bloquea. `Remove` borra todos los datos de ejemplo.
4. **Datos actuales de `one-atlas-aklz`** (reviews de prueba como `Demo (simulated)` o `Test 2`): no se tienen en cuenta ni se migran; se borran al reinstalar la app antes de la entrega.

**Plan del `architect`:** [`.claude/plans/d07-sample-data.plan.md`](../.claude/plans/d07-sample-data.plan.md).

**Al instalar: no, solo botón.** Todo el Teamwork Graph y las evidencias van con `asUser().requestTeamworkGraph`; `asApp()` no lo tiene en `@forge/api` 8.5.1, y el evento de instalación no lleva usuario. Además el equipo lo elige quien carga. Contrastado con el código y los tipos de `@forge/api`, no con la documentación de Forge.

**Respuestas del usuario a las dudas del plan (2026-12-08), contrastadas con la Definición:**

5. **Manager vacío y sin edición.** La Definición solo deja editar en Draft («OPEN: Nada es editable») y las reviews de ejemplo nacen Open o Closed. Sustituye a «HR puede elegirlo luego»: ningún manager ve los datos de ejemplo.
6. **Equipo:** cualquier equipo real de 4 o más personas. Si quien carga no es miembro, se le añade como participante solo en esas reviews de ejemplo, sin tocar el equipo real. No se crea ningún equipo ni grupo: el Teamwork Graph es de solo lectura, la API de Teams pide una clave de la organización y un grupo de Jira exige ser administrador del site, no se borraría con `Remove` y los participantes salen de equipos (D-06).
7. **Rovo:** se generan el resumen por persona y los temas de la review Closed de ejemplo, como en una review real (quedan marcados como `Sample`). El agente Rovo excluye las reviews de ejemplo.
8. **Ventana de la review Open de ejemplo:** `windowOpens` = día de carga, `windowCloses` = +30 días. Pasado ese plazo se cierra sola, como dice la Definición.
9. **Anonimato en la review Open de ejemplo:** se acepta. Solo responde de verdad quien carga, así que el `x of 3` revela que escribió esa persona. Las notas siguen ocultas sin 3 de 3 y son datos de ejemplo de quien los cargó.
10. **Etiqueta `Sample`** en todos los sitios donde aparece una review de ejemplo: lista, detalle, card de My reviews, fila de My results y página de respuestas de una persona.
11. **Acceso de quien carga:** sin regla nueva de permisos. El selector de HR admin pasa a ser múltiple, con una opción fija «Jira administrators» marcada por defecto (ver la nota de D-06 del 2026-12-08). Con eso el administrador de Jira es HR admin salvo que se desmarque.
12. **Textos:** escribo un borrador en el plan (nombres de las dos reviews, aviso sin equipo de 4+, selector de equipo, confirmación de `Remove`, mensajes de éxito y error, plantillas de comentario por banda de nota). El usuario lo revisa antes de implementar la UI; el backend puede avanzar.

13. **Pantalla (2026-12-08, tras verla en `david-dev`):** `Settings` pasa a tener dos pestañas ADS, `HR admins` y `Sample data`. En `Sample data` el equipo se elige con el mismo selector que el paso People del wizard (buscador `Search teams` y rejilla de tarjetas con avatar, descripción y tamaño), con selección de un solo equipo. Sustituye al desplegable `Team`.

14. **Más reviews de ejemplo (2026-12-08, tras probar en `one-atlas-odqd`):** con una sola review Closed no se ve Insights generales («Insights across reviews appear after your second closed review»). `Add` crea **4 reviews Closed + 1 Open**: cuatro periodos seguidos de 90 días hacia atrás desde el día de carga (cada uno con sus evidencias reales de Jira de ese periodo) y la Open actual. Las reviews de ejemplo **sí cuentan en Insights generales**, junto a las reales y con la etiqueta `Sample`; sustituye a «fuera de Insights generales» de la propuesta de diseño. Contraste con la Definición: Insights generales es «comparativa entre reviews cerradas, con selector de rango (últimas 3 reviews o últimos 2 años)»; no dice nada de datos de ejemplo. Riesgo conocido: mientras haya datos de ejemplo, las medias y tendencias de Insights generales los incluyen; se quitan con `Remove`. Pendiente: medir el tiempo de `Add` (límite de 25 s del resolver). Plan del `architect`: sección 13 de [`.claude/plans/d07-sample-data.plan.md`](../.claude/plans/d07-sample-data.plan.md).

    **Respuestas del usuario al plan (2026-12-08):**
    - **Nombres:** las Closed llevan el rango de meses del periodo, `Sample – <team> – Sep–Dec 2026` (con año en cada extremo si el periodo cruza de año: `Nov 2025–Feb 2026`). La Open sigue como `Sample – <team> – In progress`. Sustituye a `Last quarter`.
    - **Textos aprobados:** descripción de `Sample data`: «Load five example reviews built from a real team and its Jira work: four closed reviews, one for each of the last four quarters, and one open review you can answer. Ratings and comments are made up and marked as Sample. Sample reviews also count in Insights across reviews, together with real ones, until you remove them. Nothing is sent to anyone.» Tras `Add`, se añade: «Summaries are generated in the background and can take a few minutes.»
    - **La Open de ejemplo nunca entra en Insights generales**, aunque se cierre sola a los 30 días: solo cuentan las 4 que nacen Closed.
    - **Periodos antiguos sin evidencias:** se acepta (notas de 2 a 4 y 0 % de evidencias); no se inventan evidencias. Tope provisional `SAMPLE_MAX_PEOPLE = 12` hasta medir.
    - `Review rules` (D-11): revisado, sin cambios; ninguna afirmación pasa a ser falsa.

    **Decididas por mí:** Insights generales carga las reviews con una consulta `IN (...)` en lugar de una por review (regla de Forge SQL de `CLAUDE.md`), no con lotes de `Promise.all`; la caché de temas entre periodos no se vacía en `Remove` (su clave no lleva `review_id` y vaciarla borraría la de las reviews reales); en ejes y leyendas de los gráficos la marca de ejemplo es el prefijo `Sample –` del nombre y el `Lozenge` va en la tabla de evidencias por periodo.

15. **Datos de ejemplo más vistosos (2026-12-08, tras verlos en `one-atlas-odqd`):** con DEISER solo el último periodo tenía evidencias (48 %) y los anteriores 0 %; las notas suben igual para todos.
    - **Evidencias por periodo, solo del Teamwork Graph:** se piden por separado para cada periodo (hoy una sola lectura de todo el año, recortada a 100 y con aviso `list truncated`) y se suman otras relaciones de Jira del grafo (incidencias creadas o comentadas por la persona, además de las de trabajo). Siguen siendo solo incidencias de Jira (punto «Evidencias reales»). Sin JQL ni evidencias inventadas: si un periodo queda vacío, es 0 %.
    - **Etiqueta de periodo en Insights generales, para todas las reviews:** trimestre del final del periodo, como el wireframe v2 (`Q4 2026`, `↑ 0.1 vs Q3`, `Q2 → Q4`), con el nombre completo en el tooltip. Decidido por mí: si dos reviews mostradas caen en el mismo trimestre, esas dos usan el rango de meses (`Oct–Nov 2026`) para no repetir etiqueta.
    - **Marca de ejemplo en Insights generales:** aviso en la cabecera cuando alguna review mostrada es de ejemplo, texto aprobado «Includes sample data. Remove it in Settings.». Sustituye a la etiqueta `Sample` en ejes y leyendas (punto 10).
    - **Historias por persona**, repartidas al azar en cada `Add` (cada carga es distinta) y con comentarios de plantilla que las siguen para que los temas de Rovo suban o bajen: recupera tras un bache; autoevaluación inflada que se va cerrando; estable y fuerte; va a peor en un proyecto concreto; recién incorporado (solo en los periodos recientes); se infravalora (brecha negativa que se cierra); compañeros discrepan (notas dispersas, el extremo con evidencia); y, a nivel de equipo, un bache de todo un equipo en un periodo que se recupera después. Las notas siguen inventadas y marcadas como ejemplo; 1 o 5 solo con evidencia; la IA no puntúa.
    - **Hasta 3 equipos** por `Add` (cada uno de 4 o más personas), selección múltiple en el mismo selector de tarjetas; se mantienen 4 Closed + 1 Open. Tope total de personas tras medir el tiempo de `Add` (límite de 25 s). Sustituye a «un solo equipo» de los puntos 6 y 13.

    **Respuestas del usuario al plan (sección 14 del plan, 2026-12-08):**
    - **Evidencias:** las consultas del grafo que usamos no filtran por fecha. Se acepta una lectura completa por persona, sin el recorte de 100, repartida por periodo con cupo propio; antes se comprueba si el grafo acepta filtro de fecha y, si lo acepta, se usa. Si `Add` sigue subiendo de tiempo, se pasa a trabajo asíncrono para no ir justos con los 25 s. Ojo: las lecturas del grafo van con `asUser` y una cola de Forge no lleva usuario; lo asíncrono sería la escritura y los resúmenes, o dividir `Add` en varias llamadas desde el frontend.
    - **Aviso de Insights generales:** «Includes sample data. A Jira admin can remove it in Settings.» (un HR admin que no es administrador de Jira no ve `Settings`). Sustituye al texto aprobado antes.
    - **Nombres de las reviews de ejemplo:** `Sample – Q4 2026` (trimestre del final del periodo, la misma etiqueta que Insights generales) y `Sample – In progress`, con uno o varios equipos. Sustituye a `Sample – <team> – Sep–Dec 2026` del punto 14. Decidido por mí: si dos periodos de ejemplo caen en el mismo trimestre (el paso de 91 días lo permite según el día de carga), se aplica la misma regla de colisión que en Insights generales (rango de meses).
    - **Descripción de `Sample data`:** «Load five example reviews built from up to three real teams and their Jira work: four closed reviews, one for each of the last four quarters, and one open review you can answer. Ratings and comments are made up and marked as Sample. Sample reviews also count in Insights across reviews, together with real ones, until you remove them. Nothing is sent to anyone.»
    - **Selector aprobados:** «Choose up to 3 teams with 4 or more people each. Sample data uses at most 12 people in total. If you are not in a team you choose, you are added to the sample reviews so you can try the review form.»; «{k} of 3 teams selected»; error «Each team needs at least 4 different people. Some people belong to more than one of the teams you chose.»
    - **Wireframe v2 en Insights generales:** se muestran los trimestres bajo los mini gráficos y la línea de contexto pasa a «{periodos}. Only closed reviews with answers are included. Groups under 3 people are hidden. No rankings.» (p. ej. «Q2, Q3 and Q4 2026.»).
    - **Comentarios de plantilla de las historias:** el usuario los revisa viendo los datos en `david-dev`.
    - **Riesgo aceptado por el usuario:** los títulos de las incidencias de los datos de ejemplo se leen con los permisos de quien carga (`asUser`); otro HR admin que abra esas respuestas puede ver títulos de incidencias a las que no tiene acceso en Jira. Son datos de prueba que carga un administrador de Jira.
    - Decidido por mí tras la revisión: una incidencia que solo sale en el feed de trabajo de la persona (vigilada, mencionada) cuenta solo por sus propios comentarios, no por su fecha de creación o resolución.
    - **Fechas reales desde Jira (decisión del usuario, 2026-12-10):** en `one-atlas-aklz` el Teamwork Graph devolvió `createdAt` de noviembre-diciembre de 2026 para incidencias que Jira creó en 2025 (p. ej. `CX-1`, 2025-05-20): parece la fecha de indexado del grafo, no la de Jira. Con solo el grafo todo cae en el último periodo. Se mantiene el grafo para saber **qué** incidencias son de cada persona y se leen sus **fechas** reales en Jira (`created`, `resolutiondate` y fechas de los comentarios de la persona) por API REST, en lote, a partir de las claves que dio el grafo; sin JQL para descubrir trabajo y sin scopes nuevos (`read:jira-work` ya está). Sustituye a «solo del Teamwork Graph» del punto 15 para las fechas.
    - **Solo personas (decisión del usuario, 2026-12-10):** las cuentas que no son personas (apps, bots como `config-fy26-bot`) no entran en los datos de ejemplo ni cuentan en el tamaño de los equipos del selector.
    - **JQL para las evidencias de ejemplo (decisión del usuario, 2026-12-10, sustituye a «solo Teamwork Graph» y a «sin JQL»):** probado en `one-atlas-aklz`, el grafo no incluye en sus listas el trabajo antiguo (p. ej. `ITS-6264`, creada 2026-03-10, de un miembro de AWS Support), así que Q1–Q3 salían siempre al 0 %. Las evidencias de ejemplo se buscan con una búsqueda JQL en lote para todas las personas (`assignee in (…) OR reporter in (…)`, actualizadas en el año de los periodos), con fechas reales de Jira (`created`, `resolutiondate`, comentarios propios). El grafo deja de usarse para estas evidencias. Sin scopes nuevos; solo lo que ve quien carga (`asUser`). Decidido por mí: hasta 25 personas por búsqueda, 600 incidencias en total y 60 por persona; quedan fuera las incidencias en las que la persona solo comentó. Verificado en `one-atlas-aklz` con AWS Support (2026-12-10): Q1 18 %, Q2 y Q3 0 % y Q4 75 %, que coincide con la actividad real del equipo en Jira (ninguna incidencia creada o resuelta en Q2 ni Q3); `Add` 5,2 s.
    - **Cuentas tipo bot (decisión del usuario, 2026-12-10):** cuentas como `config-fy26-bot` son para Jira cuentas normales (`accountType: atlassian`) y no se excluyen; si están en un equipo, entran como personas. Decidido por mí: se mantiene el filtro por `accountType` para apps y clientes de verdad (ya revisado, no molesta).
    - **Cuerpos de comentarios:** la lectura de comentarios de Jira trae el texto, pero solo se usan autor y fecha; no se guarda ni se registra (aviso de `security`).
    - Decidido por el `architect` y aceptado: el recién incorporado solo en equipos de 5 o más (cada persona conserva 3 compañeros); en los periodos antiguos hay una persona menos.
    - **Personas en varios equipos (decisión del usuario, 2026-12-10):** en una empresa grande es normal estar en varios equipos (país, cliente, producto, área). Sustituye al mínimo de «4 personas distintas por equipo» y a su error «Each team needs at least 4 different people. Some people belong to more than one of the teams you chose.». Ahora basta con 4 personas distintas entre todos los equipos elegidos. Cada persona sigue contando en un solo equipo por review (modelo `Participant` de la Definición, con un `teamId`), con la regla fija de abajo. Si un equipo se queda con menos de 4, la reparación de peers busca primero en el equipo y después en toda la review. Un equipo pequeño solo oculta sus agregados (mínimo 3, D-15). No se acepta que una persona cuente en varios equipos de la misma review: con grupos solapados, restar agregados podría aislar notas (D-03) y sus notas contarían dos veces.
    - **Equipo de cada persona en las reviews reales (decisión del usuario, 2026-12-10):** se usa la misma regla que en los datos de ejemplo. Quien está en un solo equipo de los elegidos va a ese. Las personas compartidas, por orden de `accountId`, van al equipo elegido con menos gente en ese momento; si hay empate, al primero elegido. Antes quedaba en el último equipo que devolvía la API: era arbitrario y podía cambiar al volver a guardar. `Review rules` (D-11) revisado: no cambia.

Decididas por mí, sin cambio funcional: evidencias de ejemplo con `suggested_by_rovo = false`; si fallan las evidencias de una persona, sus notas quedan entre 2 y 4; entidad nueva `src/sample/`; el tope de personas por juego se fija tras medir en `david-dev`.

**Siguiente paso:** borrador de textos; luego `domain-impl` y `ui-impl` según la sección 9 del plan.

### Fondo de la app (2026-12-08, decisión del usuario)

Toda la app usa fondo blanco (`elevation.surface`), como Jira, en lugar del gris `elevation.surface.sunken` que tenía desde FV-0. Las tarjetas conservan su borde.

### Sistema visual común (2026-12-10, decisión del usuario)

Tras la revisión de [`REVISION_UI.md`](REVISION_UI.md) y la maqueta [Fairview — propuesta visual](https://claude.ai/artifact/VQ18LmFM9makXff2ARRZk4), el usuario aceptó las seis propuestas (P-1 a P-6):

- **P-1 — Rovo sin contenedores violetas.** Sustituye a la parte de «los contenedores de Rovo usan los tokens de IA de ADS» (2026-12-05). Los bloques de Rovo van en fondo blanco y borde neutro, como cualquier tarjeta; el violeta queda solo en el icono de Rovo, en la etiqueta `Suggested by Rovo` y en elementos de gráfico. Se mantiene el pie `Generated by Rovo · may contain mistakes`.
- **P-2 — Paso Questions del wizard.** La lista de preguntas va primero. Rovo pasa a una columna lateral que se abre con `Suggest questions`: brief editable, sugerencias en filas con `Add`, chips de cambio y un campo libre, sin hilo de chat. Acciones de fila: `Edit` y menú `…` (Move up, Move down, Remove). El comportamiento de D-21 no cambia.
  - Implementado (2026-12-10) con estas diferencias, para no inventar textos de UI: el botón que abre la columna se llama «Draft questions with Rovo» (título que ya tenía el panel), no `Suggest questions`; las sugerencias siguen con casilla y el botón «Add N to questions» / «Replace current questions» en lugar de un `Add` por fila; no hay chips de cambio (sus textos serían nuevos): queda solo el campo «Ask for changes». Tras generar, el brief se muestra como texto, sin burbujas. Cerrar la columna no borraba las sugerencias ni el contador de 5 cambios (sustituido el 2026-12-12, «Improvements v2», P-2). Si se quieren los chips, hay que aprobar sus textos.
- **P-3 — KPIs a cero en People de una Draft**, como pide la Definición (*«4 KPIs at zero»*).
- **P-4 — Aviso de pocos compañeros en Draft.** Se mantiene, pero como icono pequeño con tooltip en la fila, no como mensaje. Desviación de «No alerts» anotada en [`PENDIENTE.md`](PENDIENTE.md) §3.
- **P-5 — `DatePicker` de ADS** en el wizard, en lugar de los campos de fecha nativos.
- **P-6 — Estilos comunes en toda la app, por fases** ([`REVISION_UI.md`](REVISION_UI.md) §4 y §5): un `PageHeader`, un `KpiTile`, títulos de sección `h2 small`, cuerpo a 14 px y `small` solo para metadatos, `Lozenge` solo para estado, `Tag` redondeado para personas, un nivel de tarjeta, enlaces reales para navegar y esqueletos de carga.

### Improvements v2 (2026-12-12, decisión del usuario)

La página [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) (Elena Bastida, 2026-12-11) y sus frames de Figma ([`wireframes/v3/`](wireframes/v3/README.md)) **tienen prioridad** sobre el «Sistema visual común» y sobre Propuestas de mejora (v1) en lo que cubren. Efecto sobre P-1 a P-6:

- **P-1 — sustituida.** Los bloques de Rovo vuelven al estilo de IA de ADS **en toda la app**: la columna de evidencias del formulario con `color.background.discovery` y `color.border.discovery` (tarjetas de evidencia en `elevation.surface`), el modal de preguntas con esqueleto de estilo IA, y los temas y resúmenes de Insights como pedía Propuestas de mejora 06 (*«the Rovo block with the ADS AI style»*). Coherente con «Brand identity and logo»: el violeta es solo para Rovo.
- **P-2 — sustituida en la forma.** El flujo «Draft questions with Rovo» pasa de columna lateral a `Modal` grande de ADS: brief, esqueleto y revisión de sugerencias dentro del modal; el paso 3 no cambia hasta confirmar; cerrar o cancelar descarta las sugerencias. Se mantienen la lista de preguntas primero, las acciones `Edit` + `…` y el comportamiento de D-21.
  - Implementado (S3, 2026-12-12). Cerrar, cancelar o `Escape` descarta todo, también **el contador de 5 cambios, que empieza de cero** al reabrir: conservarlo no limitaba nada, porque se puede volver a generar. Pulsar fuera del modal no lo cierra, para no perder las sugerencias sin querer. Añadir o reemplazar cierra el modal; el aviso «N questions added» sale bajo la lista. La confirmación de reemplazo es una segunda vista del mismo modal. El texto del error sigue siendo `Try again, or edit the questions below yourself.`, aunque en el modal las preguntas ya no quedan «below»: **pendiente** de un texto aprobado.
- **P-3 — sustituida.** Sin KPIs en People de una Draft: solo la línea `N users · N peer reviews` (Improvements v2 §06 y Propuestas de mejora 05). Contradice la Definición (*«4 KPIs at zero»*): desviación anotada en [`PENDIENTE.md`](PENDIENTE.md) §3.
- **P-4 — se mantiene**, con el icono centrado en vertical con los tags.
- **P-5 — se mantiene**, con ancho fijo (unos 200 px) y las fechas en parejas.
- **P-6 — se mantiene**, salvo la regla de superficies (ver abajo). Encaja con v2: acciones del wizard en la cabecera de página y orden por cabecera con `DynamicTable`.
- **Tabla ordenable (S4, 2026-12-13): `@atlaskit/dynamic-table`**, fijado en `19.3.9` (las posteriores piden `@atlaskit/primitives` 23 y la app usa la 22). Estrenada en «Ratings by user»; la sigue la lista de reviews (S6). El orden lo calcula el hook (las filas sin valor, al final) y cada celda lleva como `key` la posición, para que la tabla no reordene por su cuenta. Hay que pasar `defaultSortKey`/`defaultSortOrder` además de `sortKey`/`sortOrder`, o la flecha no sale al cargar. El bundle pasa de 1.804 kB a 1.859 kB (gzip 504 → 518 kB). Las tablas sin orden siguen en `DataTable`.
- **Excepción a v2 §02 (fondo):** el usuario mantiene el **fondo blanco**, aunque v2 pide `elevation.surface.sunken`. La app no pinta fondo propio (`transparent` en `app/App.tsx`): se ve el blanco de la página de Jira. Los contenedores **conservan su borde**, porque sobre blanco sin borde no se distinguen (el Figma de Settings ya lo tiene). Pendiente de comentarlo con Elena.
- **Detalles que solo están en el Figma** (frames de mejora frente a las imágenes actuales de la fila de arriba):
  - Migas: solo la página padre, con su nombre de menú (`Performance reviews`, `Pending reviews`).
  - Paso Questions: `Cancel` · `Back` · `Save review` en la cabecera (`Back` en los pasos 2 y 3 lo pide el texto de Improvements v2 §04: *«Steps 2 and 3 add a **Back** button (default appearance)»*; los frames no lo dibujan y manda el texto. Los pasos posteriores ya visitados se ven como los pasados); `Draft questions with Rovo` con el icono de destello y `Add question` con `+`.
  - Tarjeta de equipo seleccionada: fondo y borde azules.
  - Evidencias con una etiqueta más rica (`Jira work item · LPLT-11 · Done Nov 28`).
  - Settings no cambia.
- **Formulario (v2 §07):** sin botón `Save`, porque el formulario guarda solo; la captura de Figma aún lo muestra y manda el texto.
  - **Error de autosave (cierre S9, 2026-12-14):** `Couldn't save your changes. Check your connection and try again.` sale solo cuando la llamada no llega a responder. Si el backend rechaza el guardado (comentario de más de 4000 caracteres, review cerrada, evaluación ya enviada, enlace no válido) se muestra su motivo, como antes de v2: con el texto de conexión no había forma de saber por qué no se avanzaba.

### Fechas por defecto del wizard (2026-12-13, decisión del usuario)

La Definición no fija ninguna. `Period under review` propone el **último trimestre natural completo** y `Review window`, **desde hoy y 14 días** (la duración que ya tenía la plantilla). Antes eran fijas (enero–marzo de 2027): un periodo futuro deja la asignación sin señales y todos los compañeros salen como `Same team`. Cálculo en `src/shared/defaultReviewDates.ts`; es solo el valor inicial del formulario, y al editar una Draft se respetan sus fechas.

### Improvements v3 y reunión (2026-12-14, decisión del usuario)

La página [Improvements v3](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/22085636/Improvements+v3) (Leo Díaz, 2026-12-14; capturas en [`wireframes/v4/`](wireframes/v4/README.md)) y la reunión del mismo día **tienen prioridad** sobre v3 (Improvements v2) en lo que cubren. Plan: [`improvements-v3.plan.md`](../.claude/plans/improvements-v3.plan.md).

- **00** (respuestas de Leo en los comentarios de la página): `Average peer rating` se sustituye por `Team vs company average` y `Ratings with evidence` pasa a la izquierda. «Tu media» es la de tu equipo (el alcance del manager, o el equipo filtrado); HR admin sin filtro no tiene equipo propio y ve solo `Company average` (decisión del usuario, 2026-12-14). Una barra por review y serie, con la escala 1–5; la captura de −100 a 100 se toma como inspiración (se le enseñará a Leo).
- **02:** se quita la gráfica `Ratings with evidence by review`; queda la tarjeta KPI (Leo: «La pequeña»).
- **04:** `Ratings by user` al final, ordenada por gap de mayor a menor, con `Rates themselves well above peers` cuando el gap es mayor de +1 (Leo: solo cuando la persona se valora por encima). Se quita «No rankings.» de la cabecera de Insights de una review. El paginador de `View answers` sigue en orden alfabético. **Texto del aviso y cambio de cabecera: propuestos, sin confirmar.**
  - El orden por gap sustituye al alfabético por defecto (decisión anterior del 2026-12-04). **Pendiente de confirmar:** la [Definición](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n), «02 MVP scope», deja fuera «Named rankings of people», y una lista de personas ordenada por gap puede leerse como un ranking.
- **05:** `AVG` junto al valor en los KPI de gap; en la página de una persona no, porque no es una media.
- **01:** `Themes over time` pasa a `Recommended focus areas`; solo cambia el título.
- **03:** `Teams over time` pasa a `Teams vs. Company Average`. La referencia es la media de compañeros de **toda la empresa** en cada review, para todos los roles (sustituye el alcance de R7). Guarda: si fuera del alcance de quien mira hay 1 o 2 personas elegibles, no hay referencia, porque su media se podría deducir (D-15).
- **06:** Jira llama «Space» a lo que llamaba «Project»: cambian todos los textos de la UI (`Spaces and clients`, por petición de Leo, aunque D-13 diga que no existe «cliente»). Los nombres internos no cambian.
- `Review rules` (D-11): «Team and project figures…» pasa a «Team and space figures…». La media de empresa que ve un manager en `Teams vs. Company Average` no tiene frase en el acordeón (añadirla sería un texto nuevo, sin aprobar).
- **07:** se quita `Peer rating distribution`. El aviso de usuarios ocultos, que vivía en esa tarjeta, pasa al mensaje de la cabecera.
- **Rovo:** el modal y su botón se llaman `Suggest questions with Rovo` y `Ask for changes` va encima de las sugerencias. El icono de Rovo es `ai-sparkle` de ADS. El borde de 4 colores (`color.rovo.border.*`) se usa **solo mientras Rovo genera** ([guía Rovo UI](https://atlassian.design/rovo-ui/generative-border)).
- **Periodos:** `Q2 '26` en ejes y cabeceras, `Q2 2026` en tooltips y textos; una review de un año, `2025` y `Year 2025`. El rango de las tarjetas KPI dice `Last 3 reviews · Q2 '26 → Q4 '26` (se revisa al verlo).
- **Datos de ejemplo (sustituye en D-07 el calendario y los límites):** 7 trimestres móviles y 1 review anual del año anterior; hasta 5 equipos y 20 personas. El primer equipo tiene la anual y las 4 de este año; el resto, 3 trimestres del año anterior y las 4 de este. Si el primero no llega a 4 personas, la anual la toma el equipo más pequeño que sí llega (o, si ninguno llega, los más grandes juntos) y ese equipo no entra en los trimestres del año anterior; si los demás no suman 4, esos trimestres no se crean. En cada review, cada pregunta tiene al menos una respuesta con evidencia, en rampa del 40–50 % (la más antigua) al 80–90 % (la última).
- **Excepción a la regla 8 de `AGENTS.md`, solo en datos de ejemplo:** como el site no tiene incidencias antiguas, una review de ejemplo puede llevar como evidencia incidencias de fuera de su periodo. Las reviews reales no cambian.

## Contexto adicional

El comentario abierto en la Definición (2026-11-25) pide validar con Elena Bastida y Leo Díaz si falta o sobra algo del alcance. Trátalo como una invitación a confirmar, no como una decisión ya tomada.

## Cómo documentar un TODO

```ts
// TODO(D-04): origen del manager sin definir; no inventar. Ver docs/DECISIONS.md.
```

En el reporte del slice, incluye siempre una línea `Decisiones pendientes: D-xx, ...` o `Decisiones pendientes: ninguna`.
