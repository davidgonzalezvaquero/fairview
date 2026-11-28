# Datos semilla de la demo (D-07)

> Plan acordado para verificar FV-1 en `one-atlas-aklz`. **Equipo ya creado y verificado en Teamwork Graph (2026-11-27); la consulta persistida de manager sigue pendiente.** Registrar consultas persistidas requiere un administrador del site (UI o REST autenticada). No se inventan usuarios, equipos ni relaciones.

## Usuarios

Extraídos del grafo y del directorio del site (2026-11-27):

| Nombre | `accountId` | Rol en la demo |
| --- | --- | --- |
| David González Vaquero | `557058:f2b6ac2a-6b14-446d-b882-b27f35d2262e` | HR admin (grupo `administrators`) y participante |
| Alvaro Aranda Jiménez | `557058:f65c0e7e-29b8-4353-a08c-9bdc81cc0f17` | Development Manager / participante |
| Elena Bastida Alcain | `712020:9b3652b0-3000-43e5-b171-77e4e642b708` | Participante |
| Cassi Owens | `60ad32ec411c2200684cd355` | Participante |
| Alana Grant | `60ad2d2a06bf0c006a42fa84` | Participante |
| Max Taylor | `60ad3708411c2200684d57fd` | Participante |

## Equipo creado (D-06)

- **Nombre:** `Fairview Demo Team`
- **ARI:** `ari:cloud:identity::team/a8a6cda8-7ac3-40ce-9336-9afdae188daa`
- **Tipo:** Jira Team (`AtlassianTeam` en Teamwork Graph), no un grupo de Jira.
- **Miembros:** los seis usuarios de la tabla anterior.
- **Por qué seis:** con 6 miembros cada persona tiene 5 candidatos; excluyendo a sí misma y a su manager quedan suficientes para asignar 3 peers sin superar el límite de 3 evaluaciones por evaluador.
- **Verificado (2026-11-27):** `getGraphContext` del equipo devuelve 6 relaciones `atlassian_user_is_in_atlassian_team` con los seis `accountId` anteriores; el usuario actual también tiene `atlassian_user_is_in_atlassian_team` hacia este equipo. Por tanto `listTeamsForUser` y `listTeamMembers` deberían devolverlo en la full page.

### Cómo comprobarlo en la app

La app solo tiene el módulo `global:fullPage` (`manifest.yml`), **no** `global:ui`, así que no hay entrada en el menú Apps de Jira ni una pantalla independiente para FV-0. Se accede por URL:

```text
https://one-atlas-aklz.atlassian.net/apps/full-page/4690d5ae-3452-48fc-8be5-7114378b9b75/fairview
```

FV-0 es solo el esqueleto (título, eslogan y menú por rol). Para ver el equipo en FV-1: **Reviews → + Create review → Details → Next → People**. Debe aparecer `Fairview Demo Team` con 6 miembros.

## Manager (D-04)

`getPeopleInfo({ manager: true })` devuelve `null` para todos los usuarios anteriores: el site no tiene relaciones de mando cargadas en el grafo. Hasta que se carguen, la columna `Manager` quedará vacía **incluso después de registrar la consulta persistida**. Eso es coherente con D-04: no se inventa un manager.

## Periodo de la review de demo

> Pendiente de cambiar (2026-11-28): ene–mar 2027 es posterior a la entrega y daría señales a 0. Usar un periodo con contenido real (propuesta: `2026-10-01`..`2026-12-31`) tras comprobar sus fechas, y ajustar la ventana. La tabla siguiente queda obsoleta.

| Campo | Valor |
| --- | --- |
| `periodFrom` | `2027-01-01` |
| `periodTo` | `2027-03-31` |
| `windowOpens` | `2027-04-01` |
| `windowCloses` | `2027-04-15` |

## Consulta persistida de manager (D-04)

> Obsoleta (2026-11-28): no registrar esta consulta; ver D-04 en [`DECISIONS.md`](DECISIONS.md).

Registrarla como contribuidor del app `ari:cloud:ecosystem::app/1f268f39-6016-4638-980c-43199e10b367` en TWG Labs → *Saved queries*, o mediante:

```http
POST https://one-atlas-aklz.atlassian.net/gateway/api/twg/cypher-queries
Content-Type: application/json
Authorization: Bearer <token de administrador>
```

```json
{
  "appId": "ari:cloud:ecosystem::app/1f268f39-6016-4638-980c-43199e10b367",
  "name": "fairview-user-manager-reports-to",
  "cypher": "MATCH (user:AtlassianUser {ari: $userAri})-[:REPORTS_TO_RELATIONSHIP]->(manager:AtlassianUser) RETURN manager",
  "paramsSchema": [
    { "name": "userAri", "type": "ARI", "required": true }
  ]
}
```

**Importante:** el nombre exacto de la relación `reports-to` no aparece en la documentación de Teamwork Graph (solo relaciones canónicas como `atlassian_user_is_in_atlassian_team`). Confirmar el nombre real en TWG Labs antes de sustituir `REPORTS_TO_RELATIONSHIP`; no adivinarlo. Tras registrar, esperar ~1 minuto a que propague y actualizar `MANAGER_QUERY_KEY` en `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` si el `queryKey` devuelto difiere del literal actual.

El resolver usa `customQuery(queryKey: $queryKey, queryParams: { userAri: <ARI> })` y lee `columns[0].value.data` como `AtlassianUser`, por lo que `RETURN manager` encaja con el contrato actual.

## Evidencias para slices posteriores

Los proyectos `EDD`, `MC`, `LEO`, `SALES` y `CID` ya están indexados en el grafo con work items, páginas y objetivos, así que no hace falta crear contenido nuevo para FV-1. D-07 seguirá abierta hasta FV-7, donde se decidirán las fechas y combinaciones concretas de evidencias.
