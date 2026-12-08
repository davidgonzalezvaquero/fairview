# Fairview — an impartial view

> Fair reviews, seen from every angle.
> _Performance reviews based on what people actually did, not on who's reviewing them._

App **Forge Custom UI** para Jira con un agente **Rovo** que sugiere evidencias del trabajo real registrado en el **Teamwork Graph**. La IA nunca puntúa: las notas las ponen siempre personas.

## Enlaces de referencia

- Idea: [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26)
- Definición funcional: [Confluence — Definición](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n)
- Marca: [Confluence — Imagen de marca y logo](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo)
- Wireframes: [Fairview — Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv) y copia local de los 7 PNG en [`docs/wireframes/`](docs/wireframes/README.md)
- Especificación y tareas paralelas: [`docs/SPECIFICATION.md`](docs/SPECIFICATION.md)
- Plan de trabajo: [`docs/SLICES.md`](docs/SLICES.md)
- Decisiones abiertas: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Normas para agentes: [`AGENTS.md`](AGENTS.md)

## Estado actual

Bootstrap inicial creado. Incluye documentación, contratos compartidos, puertos por entidad de negocio, migraciones SQL base y un resolver `health`. El backend vive en `src/<entidad>/...`; el frontend es un proyecto independiente en `static/frontend/` con su propio `package.json`.

App registrada (`app.id` real en `manifest.yml`) y desplegada en el entorno DEV `david-dev`. Si cambian scopes o egress: `forge install --upgrade`. No se inventa ni se cambia el `app.id` a mano.

## Alcance MVP

Dentro: crear/editar/lanzar reviews, asignación automática de 3 compañeros desde Teamwork Graph (con opción de quitar), invitaciones al lanzar, formulario con evidencias sugeridas por Rovo, insights por review, _Pending reviews_ y _My results_.

Nice to have: insights entre periodos, página completa de respuestas por persona, _My results_.

Fuera: evaluación del manager y nota final, calibración manual de RRHH, rankings nominales, recordatorios, plantillas múltiples, multi-idioma y exportaciones.

## Arquitectura

- **Backend hexagonal por entidad:** `src/<entidad>/domain` (entidades, puertos y `services/<useCase>.ts`) + `src/<entidad>/infrastructure` (adapters) + `src/<entidad>/resolvers`. Entidades: `identity`, `review`, `participant`, `assignment`, `answer`, `evidence`, `insight`, `rovo` y `shared` (transversal).
- **Frontend independiente:** `static/frontend/src/pages → features → hooks/components → ports`, con adapters que usan `@forge/bridge`. Su bundle se genera en `static/frontend/build`.
- **Persistencia:** Forge SQL (una base por instalación, MySQL-compatible, sin foreign keys).
- **UI:** Custom UI React + TypeScript + Atlassian Design System / Atlaskit. Acceso por `global:ui` (Preview): menú nativo en UI Kit (`static/shell`) y la app Custom UI dentro de un `Frame`, con rutas internas.
- **IA:** `rovo:agent` con prompts con guardrails; sin notas, sin rankings, sin evidencias fuera de periodo y sin identidad de peers.

Detalle en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Puesta en marcha

### 1. Requisitos

- Node **24 LTS**: ya instalado en este entorno con nvm (`nvm use 24`); el v25.9.0 original no es soportado por Forge CLI.
- Forge CLI instalada (también como devDependency: `npx forge`) y con sesión iniciada.
- App registrada (`app.id` en `manifest.yml`) y desplegada en `david-dev`; ver [`docs/BOOTSTRAP.md`](docs/BOOTSTRAP.md) para la instalación en el sitio.

### 2. Registro de la app

```bash
npm install
npm --prefix static/frontend install
forge developer-spaces list
forge register Fairview --developer-space-id <space-id> -y
```

`forge register` escribirá `app.id` en `manifest.yml`. Ver [`docs/BOOTSTRAP.md`](docs/BOOTSTRAP.md).

### 3. Desarrollo

```bash
npm run validate     # backend + typecheck/build del frontend
forge lint           # valida manifest, scopes y egress
forge deploy -e development
forge install --demo-site --product jira
forge tunnel         # hot reload + logs, solo Chrome/Firefox
```

Para trabajar solo la UI: `npm --prefix static/frontend run dev`. Para generar el bundle que consume Forge: `npm run build:frontend`.

Si cambias `permissions`, `external` o módulos del manifest, haz `forge deploy` y actualiza la instalación (`forge install --upgrade`).

## Scripts

| Script                            | Qué hace                                                                   |
| --------------------------------- | -------------------------------------------------------------------------- |
| `npm run typecheck`               | `tsc --noEmit` con modo estricto.                                          |
| `npm run lint`                    | ESLint flat config para TS/TSX + hooks de React.                           |
| `npm test`                        | Jest con ts-jest.                                                          |
| `npm run validate`                | Backend + `npm --prefix static/frontend run validate` (typecheck y build). |
| `npm run build:frontend`          | Genera `static/frontend/build` con Vite.                                   |
| `npm run format` / `format:check` | Prettier.                                                                  |
| `npm run lint:forge`              | `forge lint` (requiere app registrada).                                    |

## Mapa de slices

Estado a 2026-12-08. El detalle de cada criterio está en [`docs/SLICES.md`](docs/SLICES.md) y lo que falta, en [`docs/PENDIENTE.md`](docs/PENDIENTE.md).

| Slice                                         | Estado                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| FV-0 App instalable y esqueleto por rol       | Hecho; menú de manager y participante sin ver en el site                |
| FV-1 HR crea una review en Draft              | Hecho                                                                   |
| FV-2 Asignación 360 y lanzamiento             | Hecho                                                                   |
| FV-3 Autoevaluación                           | Hecho                                                                   |
| FV-4 Peer review con evidencia Rovo           | Hecho; Bitbucket y Goals sin comprobar en el site                       |
| FV-5 Cierre e Insights por review             | Hecho; cierre automático sin ver en el site                             |
| FV-6 Rovo: resúmenes, temas, heatmap y agente | Hecho; acciones del agente sin probar como manager o participante       |
| FV-7 Packaging de demo                        | En curso: faltan datos semilla, enlace de instalación y vídeo           |
| FV-8 / FV-9 Nice to have                      | Hecho; sin probar como manager o participante                           |

## Nota MCP

Los servidores `atlassian`, `ads` y `forge` están configurados en `opencode.json`. Atlassian usa el endpoint v2. Forge y ADS se consultan desde Code Mode; las reglas de uso están en `AGENTS.md`.
