# Datos semilla de la demo (D-07)

> Plan acordado para verificar FV-1 en `one-atlas-aklz`. **Pendiente de crear en el site.** La API expuesta al entorno de desarrollo no permite crear Jira Teams ni registrar consultas persistidas: ambos pasos requieren un administrador del sitio en la UI/REST autenticada. No se inventan usuarios, equipos ni relaciones.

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

## Equipo a crear (D-06)

- **Nombre:** `Fairview Demo Team`
- **Tipo:** Jira Team (`AtlassianTeam` en Teamwork Graph), no un grupo de Jira.
- **Miembros:** los seis usuarios de la tabla anterior.
- **Por qué seis:** con 6 miembros cada persona tiene 5 candidatos; excluyendo a sí misma y a su manager quedan suficientes para asignar 3 peers sin superar el límite de 3 evaluaciones por evaluador.
- **Cómo crearlo:** Jira → *People/Teams* → *Create team* → añadir los seis miembros. No existe un endpoint REST documentado y accesible desde este entorno para crear el equipo, así que este paso es manual.

## Manager (D-04)

`getPeopleInfo({ manager: true })` devuelve `null` para todos los usuarios anteriores: el site no tiene relaciones de mando cargadas en el grafo. Hasta que se carguen, la columna `Manager` quedará vacía **incluso después de registrar la consulta persistida**. Eso es coherente con D-04: no se inventa un manager.

## Periodo de la review de demo

| Campo | Valor |
| --- | --- |
| `periodFrom` | `2027-01-01` |
| `periodTo` | `2027-03-31` |
| `windowOpens` | `2027-04-01` |
| `windowCloses` | `2027-04-15` |

## Consulta persistida de manager (D-04)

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
