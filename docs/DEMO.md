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
- **Verificado en navegador (2026-11-27):** capturas en `docs/images/`. El wizard abre en Details con las fechas `2027-01-01..2027-03-31` y ventana `2027-04-01..2027-04-15`; el paso People muestra `Fairview Demo Team (6)`; **Save review** crea la Draft `Test 2` y el detalle abre en People con 6 personas y peers anónimos `Peer A/B/C`. Sin mensajes de error en pantalla. `Review rules` sigue vacío por D-11 y **Launch review** está deshabilitado hasta FV-2.
- **Pendiente:** registrar la persisted query de manager (D-04); el site tampoco tiene relaciones de mando cargadas, así que la columna `Manager` seguirá vacía.

### URL de la full page

```text
https://one-atlas-aklz.atlassian.net/apps/full-page/4690d5ae-3452-48fc-8be5-7114378b9b75/fairview
```

`forge install list` muestra la instalación activa. **Al desinstalar y volver a instalar se genera un nuevo ID de instalación**, así que hay que copiar ese valor en la URL; usar un ID antiguo da página no encontrada. IDs usados: `8384965a-...` (instalación anterior) y `4690d5ae-3452-48fc-8be5-7114378b9b75` (actual).

> `global:fullPage` **no crea una entrada automática en el menú Apps de Jira**. Se accede solo por URL (o desde un enlace dentro de la app). Si se quiere un enlace en el menú Apps haría falta añadir otro módulo, por ejemplo `jira:globalPage`; eso cambiaría el alcance y debe decidirse explícitamente.

### Guion de verificación

1. Abrir la URL con un usuario de `administrators` (administradores del sitio). Debe cargar `Fairview` sin errores en la consola del navegador.
2. El menú debe mostrar **Insights**, **Reviews** y **Me → My reviews**; el backend devuelve esas claves en `getCurrentUser`.
3. Con un usuario manager (debe existir como `manager_account_id` en `participants`), el menú debe mostrar solo **Insights** y **Me → My reviews**.
4. Con un participante (debe existir como `account_id` en `participants`), el menú debe mostrar solo **Me → My reviews**.
5. Un usuario sin rol no debe ver elementos de menú.
6. `setHrGroup` solo debe aceptar el nombre de grupo si el usuario pertenece a `administrators`; no hay UI para esta configuración en el MVP.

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
