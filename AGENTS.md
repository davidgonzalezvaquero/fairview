# AGENTS.md — Fairview

> Reglas obligatorias para cualquier agente de IA que trabaje en este repositorio.
> Léelas antes de crear, editar o borrar código. Si una regla entra en conflicto con una instrucción puntual, pregunta antes de actuar.

## 0. Fuentes de verdad

| Fuente                                                                                                              | Para qué                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26)                                                        | Idea original, contexto y adjunto del formulario.                                                                              |
| [Definición funcional](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n)               | Alcance MVP, reglas de negocio, pantallas, criterios de aceptación, modelo de datos, guía de desarrollo con IA. **Mandatory**. |
| [Imagen de marca y logo](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo) | Colores, semántica teal/ámbar/violeta, tipografía, logo.                                                                       |
| [Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv) y `docs/wireframes/`                                | Copia de los textos de UI en inglés y referencia visual; los 7 PNG están en el repo, con transcripción OCR orientativa.        |
| [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) y `docs/wireframes/v2/` | Cambios de diseño, UX y copy posteriores a la Definición, colores de gráficos (bloque 10), logo e ilustraciones; en las pantallas que cubren, mandan sobre los wireframes v1. |
| [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2), su Figma y `docs/wireframes/v3/` | Segunda ronda de diseño, UX y copy (Elena Bastida). En lo que cubren mandan sobre Propuestas de mejora y v2, con las excepciones de `DECISIONS.md` («Improvements v2»). |
| `docs/SPECIFICATION.md`                                                                                             | Especificación detallada, contratos y desglose de tareas por slice.                                                            |
| `docs/SLICES.md`                                                                                                    | División vertical acordada y orden de construcción.                                                                            |
| `docs/DECISIONS.md`                                                                                                 | Decisiones abiertas; no resolverlas por inventar.                                                                              |
| `docs/BOOTSTRAP.md`                                                                                                 | Registro de la app, entorno y primeros comandos Forge.                                                                         |
| `src/README.md`                                                                                                     | Organización del backend por entidad de negocio.                                                                               |

**Entrega del concurso:** 2026-12-22 12:00 PST — enlace de instalación + vídeo de demo < 5 min.

**Regla de consulta:** La [Definición funcional](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) de Confluence es la fuente de verdad. Ante cualquier duda o pregunta, y antes de diseñar o proponer una decisión, consulta primero Confluence (la Definición, sus comentarios y las páginas relacionadas) y contrasta. Solo si ahí no se resuelve, pregunta al usuario, ya con los datos contrastados: qué dice la fuente (con cita), qué no dice y qué propones. Si `docs/`, un plan o un wireframe la contradicen, dilo; no lo resuelvas por tu cuenta. Los subagentes sin acceso a Confluence devuelven la duda a quien los lanzó, que la contrasta.

## 1. Estado actual del bootstrap

- El repositorio se ha inicializado con documentación, tipos compartidos, puertos por entidad, DDL base y un resolver `health`. **No hay código de producto implementado todavía**.
- El backend vive en `src/<entidad>/...` (una carpeta por entidad de negocio; servicios divididos por caso de uso). El frontend es un proyecto independiente en `static/frontend/` con su propio `package.json` y `src/`.
- `manifest.yml` ya tiene `app.id` real, escrito por `forge register`. Nunca lo cambies a mano ni copies un UUID de otra app.
- Entorno listo para desarrollar: Node `v24.22.3` (instalado con nvm; el `v25.9.0` original no es soportado por Forge CLI), npm `11.12.1`, Forge CLI instalada y con sesión iniciada. `npm run validate` y `forge lint` pasan.
- Desplegado en el entorno DEV `david-dev`. Tras cambiar scopes o egress, ejecutar `forge install --upgrade`.
- **`tsconfig.json` de la raíz debe tener `noEmit: false`**: el `ts-loader` de Forge necesita que TypeScript emita JS para empaquetar los handlers. `npm run typecheck` ya añade `--noEmit`, así que no genera ficheros en local.
- Atlassian MCP ya apunta a `/v2/mcp`. Forge y ADS están configurados en `opencode.json`.

## 2. Reglas innegociables

1. **Una fase vertical cada vez.** Trabaja solo en el slice activo de `docs/SLICES.md`. Al terminar, enumera qué criterios de aceptación cumple.
2. **No inventes** campos, estados, pantallas, textos de UI ni reglas que no estén en la Definición. Si falta algo, añade un `TODO` con enlace a `docs/DECISIONS.md` y pregunta.
3. **La UI va en inglés** y los textos se copian de los wireframes/Definición.
4. **La IA nunca puntúa.** Rovo sugiere evidencias y resume; no devuelve notas, rankings ni ordena personas.
5. **Todo cálculo en backend**: medias, gaps, umbrales de anonimato (3/3, ≥3), completitud y validaciones. El frontend solo pinta lo que recibe.
6. **Permisos en resolvers**, nunca solo en la interfaz. HR admin / manager / participante se comprueban en backend.
7. **Anonimato absoluto (D-03):** a ningún evaluador —HR admin, manager, participante, Rovo ni nadie— se le revela jamás qué persona escribió una evaluación de compañero. Ningún resolver, DTO, log de UI, export ni pantalla puede incluir el `accountId` (ni otro identificador equivalente) del autor de una respuesta peer. Las respuestas peer se muestran siempre como `Peer A/B/C`, estables, aleatorias y generadas en backend. La asignación no es una respuesta (D-12): solo con la review en Draft, HR admin ve el nombre y el motivo de cada evaluador, sin etiqueta A/B/C y en orden alfabético; en Open y Closed solo ve el progreso `x of N`. Nada puede permitir relacionar ese nombre con una etiqueta o una respuesta (tampoco `assignmentId` ni el orden). Esta regla no se relaja bajo ningún concepto, ni siquiera para "calibración".
8. **Evidencias solo del periodo** `periodFrom..periodTo`; toda evidencia se guarda con URL y se abre en pestaña nueva. Excepción (D-08, 2026-12-01): los enlaces pegados a mano que no sean de Jira del site —externos y de Confluence— se aceptan como `Link` sin comprobar el periodo. Las sugerencias se verifican siempre. Excepción solo para datos de ejemplo (2026-12-14): como el site no tiene trabajo antiguo, una review de ejemplo puede llevar evidencias de fuera de su periodo; las reviews reales no cambian.
9. **Resolvers no lanzan excepciones:** devuelven `Result<T>`; registran el error con `console.error` antes de devolverlo.
10. **Sin errores en consola** y con datos semilla antes de dar un slice por terminado.

## 3. Stack

- Forge **Custom UI** (React + TypeScript estricto) para todas las pantallas.
- Única excepción en UI Kit (D-20, 2026-12-01): la carcasa de `global:ui` en `static/shell/`, que solo pinta el menú nativo y el `Frame` con la Custom UI. Tiene su propio `package.json`; no contiene pantallas ni reglas de negocio, y llama a `getCurrentUser` directamente para el menú.
- **Atlassian Design System / Atlaskit** para todos los componentes. No usar otras librerías de UI.
- **Forge SQL** para persistencia. MySQL-compatible, ANSI SQL, sin foreign keys.
- **Rovo Agent** (`rovo:agent`) para sugerencias y resúmenes; acciones añadidas en FV-6.
- Jest + ts-jest para tests; ESLint flat config + Prettier.

## 4. Arquitectura hexagonal

### 4.1 Backend: una carpeta por entidad de negocio

El backend **no** usa `src/backend/...`. La primera carpeta dentro de `src/` es una entidad de negocio. Dentro de cada entidad, los servicios se dividen por **caso de uso** (un fichero por caso de uso), no por capas globales.

```text
src/
├── shared/                 # transversal: tipos, Result, migración SQL, resolver health
├── identity/               # usuario actual y roles
├── review/                 # Review + Question
├── participant/            # Participant, manager y equipo
├── assignment/             # SELF/PEER y señales de Teamwork Graph
├── answer/                 # Answer y escala 1–5
├── evidence/               # Evidence y validación en notas 1/5
├── insight/                # agregados, umbrales 3/3 y ≥3, PersonSummary
└── rovo/                   # RovoGateway, prompts y acciones

src/<entity>/
├── domain/
│   ├── entities.ts         # tipos puros de la entidad (re-export de shared/types)
│   ├── ports.ts            # contratos que necesita la entidad
│   └── services/
│       └── <useCase>.ts    # un caso de uso por fichero
├── infrastructure/         # adapters: SQL, Teamwork Graph, Rovo, identidad
└── resolvers/              # un resolver delgado por caso de uso
```

**Regla de dependencias:** `resolvers → domain/services → domain/ports ← infrastructure`.
`domain` **nunca** importa Forge, SQL, React ni adapters. Los adapters implementan puertos y se inyectan desde el composition root de cada resolver. Los casos de uso se nombran con verbo: `assignPeers.ts`, `validateEvidence.ts`, `anonymizePeerAnswers.ts`, `aggregateReview.ts`.

Detalle y convenciones en [`src/README.md`](src/README.md).

### 4.2 Frontend: proyecto independiente en `static/frontend`

El frontend tiene su propio `package.json`, `tsconfig.json`, `vite.config.ts` y `src/`. Forge consume el bundle generado en `static/frontend/build`.

```text
static/frontend/
├── index.html              # entry point de Vite
├── vite.config.ts          # alias @shared -> ../../src/shared
├── build/                  # generado por `npm run build`; no editar a mano
└── src/
    ├── app/                # composition root: providers, router, App.tsx
    ├── pages/              # componentes por ruta; sin reglas de negocio
    ├── features/           # una carpeta por slice: components/, hooks/, use-cases/
    ├── components/         # componentes pequeños y "tontos", reutilizables, con props
    ├── hooks/              # hooks reutilizables (useReviews, useReviewForm, useCurrentUser)
    ├── ports/              # interfaces de llamada al backend
    ├── adapters/           # implementación con @forge/bridge
    └── types/              # view models del frontend
```

**Regla de dependencias:** `pages → features → hooks/components → ports`; `adapters` implementan `ports` y se inyectan en `app`. Ningún componente importa un adapter directamente.

### 4.3 Tipos compartidos

`src/shared/types` contiene solo DTOs/tipos de datos usados por backend y frontend. No contiene lógica ni imports de Forge/React. El frontend los consume con el alias `@shared/types` configurado en `static/frontend/vite.config.ts` y `static/frontend/tsconfig.json`; **no los duplica**.

## 5. Normas de backend

- Un resolver por caso de uso en `<entity>/resolvers/`, exportado con `resolver.getDefinitions()`.
- Tipar `resolver.define<Payload, Result<Response>>(...)`; reutilizar los tipos compartidos.
- Los servicios van en `<entity>/domain/services/` con un fichero por caso de uso; no agrupes reglas de varias entidades en el mismo fichero.
- Reducir `context` a los campos needed al inicio del resolver; nunca pasar el `context` crudo al dominio.
- Forge SQL: DDL idempotente (`CREATE TABLE IF NOT EXISTS`), un único `migrationRunner`, sin `AUTO_INCREMENT`, una sola query por statement, sin claves foráneas. Añadir scopes con la MCP de Forge, nunca a ojo.
- Forge SQL: nada de una consulta por elemento de una lista en paralelo (`Promise.all` sobre `rows.map(...)`). Una invocación con demasiadas consultas a la vez falla con `CONNECTION_QUEUE_LIMIT_REACHED`. Usa `IN (...)` con `GROUP BY` para que el número de consultas no dependa del número de elementos. Ver [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#consultas-por-invocación).
- Teamwork Graph: los nombres de operación GraphQL deben tener forma `[company]_[operation]` (empresa ≥ 3 caracteres, operación ≥ 4, total ≤ 100), p. ej. `Fairview_ListTeams`. Un nombre sin guion bajo hace que el resolver devuelva `Unable to list teams`.
- Resolver = máximo 25 s. Si el trabajo es largo (asignación 360, resúmenes, cierre), va a un `consumer`/`scheduledTrigger` (55 s–900 s).
- `scheduledTrigger` corre sin contexto de usuario: si necesita identidad, usar impersonación explícita y scope correspondiente, o mover la lógica a un evento con contexto.

## 6. Normas de frontend

- Trabaja siempre dentro de `static/frontend/`; su `package.json` es la raíz del frontend. No instales dependencias de UI en la raíz del repositorio.
- Componentes **pequeños y con una sola responsabilidad**. Si un componente crece, extraer hooks y subcomponentes. Guía práctica: ≤ ~100 líneas por componente.
- Usar **hooks** para todo estado y efecto; lógica reutilizable en `hooks/` o en el hook de la feature. Nada de lógica de negocio en JSX.
- Componentes de presentación reciben props y callbacks; no hacen `invoke()` directamente.
- ADS-first: antes de escribir un componente o token, consultar la MCP `ads` (`ads_plan`, `ads_search_components`, `ads_search_tokens`). No adivinar nombres de paquetes ni tokens.
- `@compiled/vite-plugin` debe ir **antes** de `@vitejs/plugin-react` en `vite.config.ts`, con `@atlaskit/tokens/babel-plugin`; sin eso, `cssMap`/`xcss` de `@atlaskit/css` se ejecutan en runtime y la app queda en blanco. La hoja `compiled-extracted-*.css` debe quedar con ruta relativa para Forge Custom UI.
- Importar `@atlaskit/css-reset` en el entry point del frontend y llamar `view.theme.enable()` de `@forge/bridge` antes de montar React; sin reset ni tema los componentes ADS se ven sin tipografía, márgenes ni tokens del producto anfitrión.
- "Suggested by Rovo" usa violeta; self usa ámbar; peers usan teal, según la página de marca. El resto de colores vienen de tokens ADS.
- Accesibilidad obligatoria en UI interactiva: consultar `ads_get_a11y_guidelines` para botones/forms/foco antes de terminar, y `ads_analyze_a11y` al revisar componentes.
- Sin estilos inline arbitrarios: usar props de componentes ADS, `xcss` o `token()` de `@atlaskit/tokens`.

## 7. Tests mínimos (no negociables)

- Asignación de compañeros: límite de 3, fallback y motivo legible.
- Evidencia obligatoria en notas 1 y 5 de evaluaciones peer.
- Anonimato: menos de 3 respuestas peer = datos ocultos; ningún `accountId` de peer en la API.
- Cualquier nueva regla de negocio añade su test unitario en `__tests__` junto al servicio.

## 8. Flujo de trabajo por slice

1. Leer el slice activo en `docs/SLICES.md` y sus criterios en la Definición.
2. Confirmar que las decisiones abiertas que afectan al slice están resueltas; si no, `TODO` + pregunta.
3. Diseñar primero el puerto/contrato; después dominio; después adapter; después UI/resolver.
4. Implementar solo ese slice de punta a punta (UI + resolver + SQL + permisos + tests).
5. Ejecutar `npm run validate` y `forge lint`.
6. Reportar: criterios cumplidos, criterios no cumplidos, decisiones pendientes y cómo se demoa el slice.

## 9. Definition of Done

- Criterios de aceptación del slice cumplidos.
- Sin errores en consola y sin `any` nuevo.
- Tests pasan, `npm run validate` limpio y `forge lint` sin errores.
- Funciona con los datos semilla y se puede mostrar en el vídeo de < 5 min.
- No se han tocado slices posteriores ni se han inventado requisitos.

## 10. Comandos

```bash
# raíz: backend + herramientas
npm install
npm run typecheck
npm run lint
npm test
npm run validate            # incluye el validate del frontend

# frontend: dependencias y bundle
npm --prefix static/frontend install
npm --prefix static/frontend run dev
npm run build:frontend      # genera static/frontend/build

# Forge
forge lint
forge deploy -e development
forge install --demo-site --product jira
forge tunnel
```

## 11. Uso de MCP

- **Forge:** usar `tools.forge.search-forge-docs`, `forge-app-manifest-guide`, `forge-backend-developer-guide`, `atlassian-design-tokens` y `get-api-required-scopes`. No memorizar keys de módulos, scopes ni límites.
- **ADS:** usar `tools.ads.ads_plan` para componentes/tokens/iconos y `ads_get_a11y_guidelines` para accesibilidad.
- Pasar siempre `appId: "none"` a las herramientas Forge hasta que `manifest.yml` tenga un `app.id` real; después leerlo del manifest.
