# Spike D-16 (P0 de W10): resultado en `david-dev` (2026-11-30)

Sonda temporal en una copia de `f901d8d`, sin commit. Solo registraba recuentos, tiempos y claves de proyecto.

| Prueba | Resultado |
|---|---|
| `asApp` `/rest/api/3/user/bulk` | 6 de 6 con `displayName` |
| `asApp` JQL del periodo | Los mismos 7 proyectos y 72 incidencias que `asUser` |
| JQL D-13 frente a solapado (`created` <= fin, `updated` >= inicio) | Mismo resultado con los datos actuales; se mantiene D-13 |
| `chat()` en consumer | OK, ~1,2 s |
| `push` desde resolver | OK |
| `push` desde `scheduledTrigger` | OK (11:00 UTC; el consumer lo procesó) |
| Reintento | Devolver `InvocationError` rompió el runtime (`TypeError ERR_INVALID_ARG_TYPE`); el reintento llegó como `FUNCTION_ERROR_HOSTED_APP_CODE` a los ~12-30 s |

**Consecuencias:** se pueden escribir `appRedactionNameReader` y `appProjectMembershipReader`. Para reintentar, propuesta (sin confirmar): el consumer lanza y corta con `retryContext.retryCount` >= 2.

## Fallo encontrado al probar (en código de `HEAD`; la sonda no toca esas rutas)

`getReview` y `getMyAssignments` fallan: la consulta `Fairview_ListTeamMembers` (`asUser().requestTeamworkGraph`) devuelve HTTP 200 con `User is not permitted to query this organization` y un error de no nulo en `/graphStore/cypherQueryV2`.

- Informes de la comunidad (no oficiales): fallos intermitentes y, en otro caso, resuelto al autorizar una vez el sitio en el Teamwork Graph query builder.
- Confirmado que es intermitente: la misma consulta funcionó y falló con 4 s de diferencia.
- Aceptado por el usuario (2026-11-30): los nombres de participantes guardados se leen por REST de Jira (`jiraUserNameReader`, `asUser`) y las consultas de Teamwork Graph reintentan ese error (`sendWithRetry`). Probado en `david-dev` (versión 11.3.0): el usuario vio las páginas bien y los logs de la visita no tienen errores.
- **Para R3:** `names` de Insights es `participantNameReader` (ya por REST). `teamworkGraphTeamNameReader` sigue en Teamwork Graph: si falla, Insights no debe caerse entero.
