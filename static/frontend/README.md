# Fairview frontend

Raíz independiente del Custom UI de Forge. Este directorio tiene su propio `package.json`, `tsconfig.json` y `vite.config.ts`.

```text
static/frontend/
├── index.html              # entry point de Vite
├── vite.config.ts          # alias @shared -> ../../src/shared
├── build/                  # generado por `npm run build`; lo consume Forge
└── src/
    ├── app/                # composition root, providers, App.tsx, main.tsx
    ├── pages/              # una página por ruta; solo composición
    ├── features/           # una carpeta por slice: components/, hooks/, use-cases/
    ├── components/         # componentes pequeños y "tontos"
    ├── hooks/              # hooks reutilizables
    ├── ports/              # contratos de acceso al backend
    ├── adapters/           # implementaciones con @forge/bridge
    └── types/              # view models del frontend
```

## Reglas

- Los componentes reciben props y callbacks; no llaman a `invoke()` directamente.
- Los adapters se inyectan desde `src/app/dependencies.ts`.
- Los DTOs compartidos se importan con `@shared/types` (alias a `../../src/shared/types`); no se duplican.
- ADS/Atlaskit para toda la UI; consultar la MCP `ads` antes de escribir componentes o tokens.
- Los textos visibles van en inglés y se copian de los wireframes/Definición.

## Comandos

```bash
npm install
npm run dev        # servidor local de Vite
npm run typecheck
npm run build      # genera static/frontend/build
npm run validate   # typecheck + build
```

Desde la raíz del repositorio, `npm run validate` también ejecuta este `validate` del frontend.
