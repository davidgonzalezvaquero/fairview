# Fairview — instrucciones para Claude Code

Antes de tocar código, lee **[AGENTS.md](AGENTS.md)** (reglas obligatorias) y **[docs/SLICES.md](docs/SLICES.md)** (slice activo). Si una instrucción de este fichero contradice `AGENTS.md`, gana `AGENTS.md` y lo dices.

## Dudas y preguntas: primero Confluence

La [Definición funcional](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) de Confluence es la fuente de verdad. Ante cualquier duda o pregunta, y antes de diseñar o proponer una decisión, consulta primero Confluence (la Definición, sus comentarios y las páginas relacionadas) y contrasta. Solo si ahí no se resuelve, pregunta al usuario, ya con los datos contrastados: qué dice la fuente (con cita), qué no dice y qué propones. Si `docs/`, un plan o un wireframe la contradicen, dilo; no lo resuelvas por tu cuenta. Los subagentes sin acceso a Confluence devuelven la duda a quien los lanzó, que la contrasta.

## Trabajo por slice

- Trabaja **solo en el slice activo**. No toques slices posteriores ni inventes requisitos.
- Si falta algo en la Definición, añade un `TODO` con enlace a `docs/DECISIONS.md` y pregunta. No lo resuelvas por tu cuenta.
- Al terminar, enumera: criterios cumplidos, criterios no cumplidos, decisiones pendientes y cómo se demuestra el slice (AGENTS.md sección 8.6).

## Comandos

```bash
npm run typecheck          # tsc --noEmit (backend)
npm run lint               # eslint . (backend + frontend src)
npm test                   # jest (backend)
npm run validate           # typecheck + lint + test + typecheck/build del frontend
npm --prefix static/frontend run dev
npm run build:frontend
forge lint
```

Antes de dar una tarea por terminada: `npm run validate` y `forge lint` deben pasar. No hagas `forge deploy`, `forge install` ni `forge register` sin confirmación explícita del usuario.

## Reglas que más se incumplen

- **Anonimato (D-03):** ningún DTO, resolver, log o pantalla expone `accountId` ni un identificador equivalente de quien escribió una evaluación de compañero. Las respuestas van siempre como `Peer A/B/C`; en Draft HR admin ve los nombres de la asignación sin etiqueta (D-12) y nada puede relacionar ambos.
- **Cálculos en backend:** medias, gaps, umbrales (3/3, ≥3), completitud. El frontend solo pinta lo que recibe.
- **Permisos en resolvers**, nunca solo en la UI.
- **Resolvers no lanzan excepciones:** devuelven `Result<T>` y hacen `console.error` antes de devolver el error.
- **UI en inglés**, textos copiados de wireframes o de la Definición.
- **`Review rules` al día (D-11):** si cambias asignación, anonimato, umbrales de 3, evidencias, estados, cierre o lo que hace Rovo, revisa los textos del acordeón con la tabla de D-11 en [docs/DECISIONS.md](docs/DECISIONS.md).
- **Sin `any` nuevo.** Colores y estilos vienen de tokens ADS, no de estilos inline. Excepción: gráficos, logo e ilustraciones usan los hex de marca del bloque 10 de Propuestas de mejora, desde un único módulo de paleta (ver `DECISIONS.md`, «Colores de marca en gráficos — revisada»).
- **Forge SQL sin consultas por elemento:** nunca `Promise.all` con una consulta por cada review, persona o asignación; falla con `CONNECTION_QUEUE_LIMIT_REACHED`. Usa `IN (...)` + `GROUP BY` ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#consultas-por-invocación)).
- **Dependencias hexagonales:** `domain` nunca importa Forge, SQL, React ni adapters.
- **`cssMap` en el mismo fichero:** define los estilos en el `.tsx` que los usa. Si se importan de otro módulo, Compiled no extrae las reglas y la app se ve sin márgenes ni rejillas, aunque `validate` pase.
- **La UI se comprueba mirándola:** compara en el navegador con los PNG de `docs/wireframes/` y, en las pantallas que cubren, con los de [`docs/wireframes/v2/`](docs/wireframes/v2/README.md) (Propuestas de mejora), que mandan sobre v1, y con los de [`docs/wireframes/v3/`](docs/wireframes/v3/README.md) (Improvements v2), que mandan sobre v2 salvo las excepciones de `DECISIONS.md`; `typecheck` y `build` no detectan fallos de diseño.

## Arquitectura

- Backend: `src/<entidad>/{domain,infrastructure,resolvers}`, un caso de uso por fichero en `domain/services/`. Ver [src/README.md](src/README.md).
- Frontend: `static/frontend/` con su propio `package.json`. Ver `AGENTS.md` sección 4.2.
- Tipos compartidos: `src/shared/types`. El frontend los importa con `@shared/types`; no los duplica.

## Subagentes

Definidos en `.claude/agents/`:

- `architect`: diseña contratos y puertos antes de implementar.
- `domain-impl`: backend (dominio, SQL, resolvers, tests).
- `ui-impl`: frontend (componentes ADS, hooks, ports).
- `reviewer`: revisión de reglas de AGENTS.md y Definition of Done (solo lectura).
- `security`: permisos, anonimato y fugas de datos (solo lectura).

Orden recomendado: `architect` → implementación (`domain-impl` y `ui-impl` en paralelo solo cuando el contrato ya está fijado) → `reviewer` y `security` sobre el mismo diff. Los subagentes de implementación no se solapan en ficheros: si tocan la misma carpeta, va uno detrás del otro.

## Hooks

`.claude/settings.json` bloquea o pide confirmación para cambios peligrosos (`app.id` del manifest, build generado, `noEmit` en tsconfig, `accountId` en capas de presentación, `forge deploy`) y ejecuta eslint tras cada edición de TypeScript.
