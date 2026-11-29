# Spike D-08b: PR, Goals y Forge LLM desde un resolver (consultado 2026-11-29). [V]=verificado en docs/paquete, [S]=supuesto
D=https://developer.atlassian.com/platform · CQ=D/teamwork-graph/curated-queries/ · SC=D/teamwork-graph/scopes/ · OT=D/teamwork-graph/api-reference/object-types/{ExternalPullRequest,AtlassianGoal,AtlassianGoalUpdate}/
Nada de esto está probado contra un site. La TWG API está en Forge **Preview** [V D/forge/call-the-teamwork-graph-api/].

## (a) Pull requests de Bitbucket
**Recomendado: Teamwork Graph, curada `atlassianUserPullRequests`.** REST de Bitbucket desde la app de Jira: **no viable** (inferencia [S] de lo siguiente).
- Multiproducto solo Jira + Confluence [V D/forge/app-compatibility/]; Bitbucket figura solo en la EAP de «Global Apps». No hay vía documentada para `requestBitbucket` desde una instalación Jira.
- REST (descartada): `GET /2.0/workspaces/{ws}/pullrequests/{user}`, `read:pullrequest:bitbucket`, solo PR de autor y por workspace [V api.bitbucket.org/swagger.json].
- Jira dev info: los GET documentados son por repositorio/propiedades, para apps proveedoras; no lista PR por usuario [V D/../cloud/jira/software/rest/api-group-development-information/]. `/rest/dev-status` es interna [S]: no usar.
- Mapeo de usuario: ninguno propio; `userId` = `ari:cloud:identity::user/<accountId>` [V CQ: ARI]. Requiere Bitbucket conectado al site/org y la cuenta Atlassian enlazada [S].
- Scopes: `read:graph:pull-request:external` [V SC] + `read:graph:user:atlassian` (ya está). Cubre PR de cualquier herramienta conectada [V SC]; filtrar por `provider` si solo Bitbucket.
- Instalación: sin módulo ni segundo producto; scope nuevo = versión major, consentimiento del admin y `forge install --upgrade` [S].
```ts
const Q = `query Fairview_UserPRs($userId: ID!, $since: String, $after: String) {
  atlassianUserPullRequests(userId: $userId, since: $since, first: 25, after: $after) {
    edges { node { ... on ExternalPullRequest { id title url status createdAt lastUpdatedAt provider { name } } } }
    pageInfo { hasNextPage endCursor } } }`;
await api.asUser().requestTeamworkGraph(Q, { userId, since: 'P120D', after }, undefined, undefined);
```
- Campos [V OT]: `createdAt`, `lastUpdatedAt`, `status` (OPEN, MERGED, DECLINED, DRAFT, UNKNOWN), `url`, `author`. **No hay `mergedAt`**: «fusionado en el periodo» = MERGED y `lastUpdatedAt` dentro (aproximación).
- Periodo: `since` es duración ISO-8601 relativa a ahora, sin `to` [V CQ]; usar solo para acotar (omitir si `from` es futuro) y filtrar en dominio: `createdAt` o `lastUpdatedAt` en from..to (día `to` completo). Un PR tocado después de `to` y creado antes de `from` se pierde (seguro para la regla).
- Límites: 25 por página, orden no documentado [V CQ]; acotar páginas. `roles` incluye creados o revisados, valores no documentados [V CQ]: introspección o filtrar por `author`.

## (b) Goals
**Recomendado: `atlassianUserGoalsAndProjects` + `atlassianGoalUpdates` por goal.** Viable y filtrable por fecha.
- Fechas [V OT]: goal `createdAt`, `updatedAt`, `url`, `name`, `owner`; goal update `createdAt`, `editedAt`, `summary`, `newState`, `updateType` (USER/SYSTEM), `creator`, `url`.
- Regla [S, propuesta]: incluir si `goal.createdAt` está en el periodo o hay un update con `createdAt` en el periodo. La evidencia enlaza al update (o al goal). No usar `updatedAt` solo (guarda únicamente el último cambio).
- Scopes: `read:graph:goal:atlassian` (ya está) + `read:graph:goal-update:atlassian` [V SC]. Falta de scope = resultado vacío sin error [V SC]. La curada mezcla proyectos: si sale vacía, probar `read:graph:project:atlassian` [S].
```graphql
query Fairview_GoalUpdates($goalId: ID!) { atlassianGoalUpdates(goalId: $goalId, first: 25) {
  edges { node { ... on AtlassianGoalUpdate { id createdAt summary url updateType } } } pageInfo { hasNextPage endCursor } } }
# lista: añadir a la query actual de goalSignals.ts `... on AtlassianGoal { id name url createdAt }`
```
- Límites: sin filtro de periodo; N+1 (una consulta por goal): máx. ~10 goals con concurrencia. Updates ordenados del más reciente al más antiguo [V CQ]: cortar al pasar `from`. Sin `roles` incluye goals vistos o favoritos [V CQ]; filtrar por `owner`/`creator` o hallar los valores por introspección.
- Goals GraphQL (`goals_search`, tiene `creationDate`/`latestUpdateDate`): **no viable en Forge**; el manifest rechaza `read:goal:townsquare` (ECO-1420) [V, staff 2026-04: community.developer.atlassian.com/t/99548].

## (c) `chat()` de `@forge/llm` en un resolver
**Sí, con presupuesto de tiempo y fallback** [S: la doc dice «Forge runtime functions», no nombra resolvers D/forge/runtime-reference/forge-llms-api-reference/].
- Versión `@forge/llm` **1.1.0** (latest), depende de `@forge/api ^8.5.1` [V npm]. Manifest: `modules.llm: [{ key, model: [claude] }]`, una vez; versión major [V D/forge/manifest-reference/modules/llm/]. Sin scope documentado [S]; confirmar con `forge lint`.
```ts
import { chat } from '@forge/llm';
const res = await chat({ model: 'claude-haiku-5-5', max_completion_tokens: 600, messages: [
  { role: 'system', content: SYSTEM }, { role: 'user', content: JSON.stringify(candidates) } ] });
const c = res.choices[0]?.message.content; // string | { type: 'text'; text: string }[]
```
- Respuesta [V tipos 1.1.0]: `{ choices: [{ finish_reason, index?, message: { role, content, tool_calls? } }], usage?: { input_tokens, output_tokens, total_tokens } }`. Sin salida estructurada: pedir JSON, validar y aceptar solo ids candidatos.
- Latencia: **sin cifra oficial**. Estimación [S]: Haiku 3-8 s, Sonnet 5-20 s con ~600 tokens. Medir en dev.
- Timeout del resolver 25 s (spike-d08), compartido con las 4 fuentes. El SDK no expone timeout ni abort [V paquete]: `Promise.race` ~10 s y devolver el orden determinista. Fuentes en paralelo, con límite propio cada una.
- Si no cabe: Async events (consumer hasta 900 s) + polling o Realtime [V D/forge/llm-long-running-process-with-forge-realtime/].
- Límites: 100 req/min y 500k tokens/min por modelo e instalación [V D/forge/limits-llm/].

## Probar en dev antes de cerrar D-08
PR de Bitbucket visibles en TWG; valores de `roles`; goals/updates con datos reales y `asUser` (solo lo visible para quien consulta); forma de errores; latencia p95. El periodo demo de 2027 aún es futuro: dará vacío con datos reales.
