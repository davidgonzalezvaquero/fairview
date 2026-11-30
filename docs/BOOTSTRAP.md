# Bootstrap de Fairview

## 1. Estado del repositorio

Este repositorio contiene la documentación, los contratos compartidos, el backend por entidad, el DDL base y el producto de [`FV-0`](SLICES.md): app instalable, Custom UI con menú por rol, resolvers `health`/`getCurrentUser`/`setHrGroup` y configuración HR para jira-admins. Los siguientes slices empiezan por [`FV-1`](SLICES.md).

`manifest.yml` ya tiene `app.id` real, escrito por `forge register`. No lo pegues a mano ni lo copies de otra app. La app está desplegada en el entorno DEV `david-dev` como v3.5.0 e instalada/actualizada en `one-atlas-aklz.atlassian.net` (Jira) con el scope `read:jira-user`.

## 2. Requisitos locales

Estado actual de este entorno:

- Node `v24.22.3` instalado con nvm (`nvm use 24`); el `v25.9.0` original no es soportado por Forge CLI.
- npm `11.12.1`.
- Forge CLI instalada (también como devDependency en la raíz: `npx forge ...`) y con sesión iniciada.
- `forge settings set usage-analytics false` ya configurado (necesario para modo no interactivo).
- `npm install` y `npm --prefix static/frontend install` ejecutados; `npm run validate` y `forge lint` pasan.

Para trabajar en local:

```bash
nvm use 24
npm install                              # raíz: backend y herramientas
npm --prefix static/frontend install      # frontend: React, ADS y Vite
npx forge --version
```

Si tenías una versión antigua de la CLI, haz una desinstalación completa antes de reinstalar:

```bash
npm uninstall -g @forge/cli && npm install -g @forge/cli@latest
```

Alternativa sin instalación global: usar el devDependency con `npx forge ...`.

## 3. Autenticación

Necesitas un API token de Atlassian con permisos de Forge (línea de **Security → API tokens** en `id.atlassian.com`) y tu correo de Atlassian.

```bash
forge login
forge developer-spaces list
```

## 4. Registro de la app (ya realizado)

```bash
forge register Fairview --developer-space-id <space-id> -y
```

`forge register` contacta con Atlassian, asigna la propiedad al `accountId` que ejecuta el comando y actualiza `manifest.yml` con un `app.id` real. Todas las llamadas a la MCP de Forge pasan ese ID en `appId` (leído del manifest).

## 5. Validación y despliegue

```bash
npm run validate              # backend + typecheck/build del frontend
npm --prefix static/frontend run dev   # solo UI, opcional
forge lint                    # manifest, scopes y egress
forge deploy -e david-dev     # entorno DEV usado en este proyecto; antes: npm run build:frontend
forge install --demo-site --product jira
forge tunnel                  # recarga en caliente + logs (Chrome/Firefox)
```

Si cambias `permissions`, `external`, módulos o añades el módulo `sql`, haz `forge deploy` y actualiza la instalación:

```bash
forge install --upgrade --product jira
```

> Añadir `sql` a una app ya instalada dispara una actualización mayor y requiere consentimiento del administrador.

## 6. Acceso a la app

La entrada es el selector de apps de Atlassian (módulo `global:ui`). La URL tiene este formato:

```text
{site-hostname}/apps/{installation-id}/{app-route}
```

- `<installation-id>`: `forge install list`.
- `<app-route>`: opcional (`insights`, `reviews`, `my-reviews`); lo gestiona la app dentro del `Frame`.
- Antes de desplegar, instalar las dependencias de la carcasa: `npm --prefix static/shell install`.

## 7. MCP configuradas

`opencode.json` incluye:

- `atlassian` → endpoint `/v2/mcp`.
- `ads` → componentes, tokens y accesibilidad de Atlassian Design System.
- `forge` → documentación de Forge, manifest, scopes y SQL.

Antes de escribir UI, consulta la MCP `ads` (`ads_plan`, `ads_get_a11y_guidelines`). Antes de tocar el manifest o scopes, consulta la MCP `forge`. Las reglas completas están en [`AGENTS.md`](../AGENTS.md).

## 8. Solución de problemas

| Síntoma | Causa probable | Acción |
| --- | --- | --- |
| `forge : El término 'forge' no se reconoce...` | CLI no instalada o no en PATH. | Instalar con npm o usar `npx forge`. |
| Error de versión de Node | Node 25 detectado. | Instalar Node 24 LTS y verificar `node -v`. |
| `Custom UI resource must be a directory` | `resources[].path` apunta a un fichero o no existe. | Debe apuntar a `static/frontend/build` y haber ejecutado `npm --prefix static/frontend run build`. |
| `found duplicate module key` | Dos módulos comparten `key`. | Unificar claves; son únicas en todo el manifest. |
| `forge lint` pide scopes | Endpoint usado sin scope declarado. | `get-api-required-scopes` y añadir el mínimo. |
| `TypeScript emitted no output for ...` al desplegar | `noEmit: true` en el `tsconfig.json` de la raíz: el `ts-loader` de Forge no recibe JS para empaquetar los handlers. | Poner `noEmit: false` en la raíz. `npm run typecheck` ya pasa `--noEmit`, así que la validación local sigue sin generar ficheros. |
| La full page queda vacía | El módulo declara `function` en vez de `resource`. | Usar `resource` + `resolver.function`. |
