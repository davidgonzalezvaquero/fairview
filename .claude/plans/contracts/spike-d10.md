# Spike S1 / D-10: señales de colaboración y manager sin pasos manuales

Consultado 2026-11-28. [V] = leído en docs; [C] = comunidad, no oficial; [S] = supuesto sin verificar. TWG API en **Forge Preview** (cambios con 1 mes de aviso) [V][1].

## Recomendación
**Señales: plan B, REST/CQL con `api.asUser()` por periodo; objetivos con consultas TWG curadas. Manager: dejarlo sin resolver y reabrir D-04.** Sin registro ni trigger de instalación (solo el consentimiento de scopes).

## Opciones
- (a) Curadas TWG: sin registro [V][3]. Hay `atlassianUserAssigned/ReportedJiraWorkItems`, `jiraWorkItemComments(since)`, `confluencePageContributors`, `atlassianUserGoalsAndProjects`, `jiraWorkItemGoals`. 25 por página; `since` es duración relativa, no `from..to`; sin curada de manager ni de co-edición [V][3]. Campos de fecha/autor no documentados.
- (b) Registrar en `avi:forge:installed:app`: **descartada**. Exige identidad de usuario contribuidor del app (`NOT_CONTRIBUTOR`) [V][2]; `requestTeamworkGraph` no admite `asApp` [V][4]. Que un trigger no pueda cumplirlo es inferencia [S].
- (c) Manifest: no encontré soporte documentado [S: ausencia, no prueba].
- (d) REST: filtra `from..to`. Elegida.
- (e) Alternativa a validar: el desarrollador registra una vez; la query pertenece al `appId` y se comprueba la instalación del llamante [V][2]. Que la misma `queryKey` sirva en otros sites **no está documentado** [S]. Si sirve, cumple D-10.

## Cálculo (revisado = R, candidato = C)
| Señal | Fuente | Detalle |
|---|---|---|
| workItems (x3) | `POST /rest/api/3/search/jql` | `(assignee = X OR reporter = X) AND created <= to AND updated >= from`; participación conjunta por incidencia [S: definición] |
| comentarios (x1) | `GET /rest/api/3/issue/{key}/comment` [S] | comentarios de C en incidencias de R y viceversa; filtrar `created` en backend |
| páginas (x2) | `GET /wiki/rest/api/search` [V][7] | `type = page AND contributor = "X" AND created <= "to" AND lastmodified >= "from"`; intersecar ids de R y C [V campos][8] |
| objetivos (x2) | TWG `atlassianUserGoalsAndProjects(userId, roles)` | intersección; **sin filtro de periodo** [V][3]. Alternativa: `jiraWorkItemGoals` sobre incidencias del periodo |

`contributor` indica que X creó o editó la página alguna vez, no que lo hiciera dentro del periodo: es una aproximación. Igual con `created/updated` en Jira.

## Scopes (añadir)
- `read:jira-work`: búsqueda y datos de incidencias [V][6]. Cobertura de comentarios no confirmada en esa descripción (hay granular `read:comment:jira`) [S].
- `search:confluence`: búsqueda CQL (granular: `read:content-details:confluence`) [V][7].
- `read:graph:goal:atlassian` (+ `read:graph:issue:jira` si se usa `jiraWorkItemGoals`) [V][9]. `read:graph:user:atlassian` ya está.
- Scope TWG ausente = sin error, resultado vacío [V][9]. Cambiar scopes = versión mayor y `forge install --upgrade` [C][10].

## Ejemplo
```ts
await api.asUser().requestJira(route`/rest/api/3/search/jql`, { method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ jql, fields: ['assignee', 'reporter'], maxResults: 100, nextPageToken }) });
await api.asUser().requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=25`);
```

## Manager
- El catálogo de relaciones **no tiene reports-to/manager entre AtlassianUser** [V][5]. La Cypher de `SEED_DATA.md` usa un marcador que no corresponde a ninguna relación listada.
- Única vía documentada: `atlassian_user_is_external_worker` > `external_worker_fills_external_position` <`external_position_manages_external_position` (y vuelta al usuario) [V][5]. Necesita consulta persistida y datos HR (conector); el site no tiene relaciones de mando (`SEED_DATA.md`).
- Defecto actual: `teamworkGraphTeamDirectory.ts` usa un nombre como `queryKey`, pero es un UUID asignado al registrar [V][2]; además el `catch` oculta el error.

## Límites y riesgos
- Paginación y llamadas N por candidato/incidencia: acotar candidatos y páginas; límites de tasa y timeout del resolver sin medir [S]. Un rate limit en TWG puede parecer resultado vacío [C][10].
- `asUser`: solo cuenta lo que ve quien lanza la asignación; la puntuación puede variar según quién lance.
- Periodo demo 2027-01-01..03-31: el contenido creado hoy cae fuera y las señales darían 0 (por las fechas de creación) [S].
- Registro persistido tuvo 502 (nov 2026), dado por resuelto [C][11]; solo funcionó con sesión de navegador, no API token [C][10].

## Sin verificar
Scope y forma de comentarios; `maxResults` real; campos y paginación de objetivos; datos de objetivos en el site; (e) en otro site; granular vs clásico en el app. Decisiones pendientes: D-10 (definiciones de señal, objetivos sin periodo), D-04 (manager).

## Fuentes (base https://developer.atlassian.com)
[1] /platform/forge/call-the-teamwork-graph-api/ · [2] /platform/teamwork-graph/persisted-cypher-queries/ · [3] /platform/teamwork-graph/curated-queries/
[4] /platform/forge/apis-reference/ui-api-bridge/requestTeamworkGraph/ · [5] /platform/teamwork-graph/api-reference/relationship-types/overview/
[6] /cloud/jira/platform/scopes-for-oauth-2-3LO-and-forge-apps/ · [7] /cloud/confluence/rest/v1/api-group-search/ · [8] /cloud/confluence/advanced-searching-using-cql/
[9] /platform/teamwork-graph/scopes/
[10] https://community.developer.atlassian.com/t/103629 · [11] https://community.developer.atlassian.com/t/103830
