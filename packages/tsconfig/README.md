# @dopaminita/tsconfig

Build settings that every package would otherwise paste. Nothing here runs in the
product.

| File | What it is for |
| --- | --- |
| `tsconfig.base.json` | what all of them share |
| `tsconfig.library.json` | packages that compile to `dist/` |
| `tsconfig.nestjs.json` | the API and `packages/backend/*` |
| `vite-chunks.mjs` | how `apps/web` splits its bundle |
| `vitest-frontend.mjs` | the two test projects of a frontend package: with the React Compiler, and without it for `*-render.spec.tsx` |
| `depcruise/*.cjs` | the import rules each package's `.dependency-cruiser.cjs` extends |

```json
{ "extends": "@dopaminita/tsconfig/tsconfig.library.json" }
```
