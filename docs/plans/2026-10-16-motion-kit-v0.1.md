# motion-kit v0.1 — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar `@yewdielmartinez/motion-kit` v0.1 con núcleo, recetas Spencer + words/flow/pop/fit-text, adaptadores React y vanilla, CLI `add`/`skill`, playground y skill de Claude, según `docs/specs/2026-10-16-motion-kit-v0.1-design.md`.

**Architecture:** Paquete único ESM en `packages/motion-kit` (tsup). Cada receta es `createX(root, opts) → Instance` sobre GSAP con limpieza por `gsap.context()` + un `scope` de listeners/observers. `auto/` y `react/` solo envuelven esas funciones. El CLI copia fuentes siguiendo los imports relativos desde la receta.

**Tech Stack:** pnpm 11 workspaces, TypeScript 5.9, tsup 8, GSAP 3.14 (ScrollTrigger, SplitText, CustomEase), vitest + jsdom + @testing-library/react, Astro 6 + @astrojs/react (playground), GitHub Actions + GitHub Packages.

**Origen del código:** el portfolio (`C:\Users\venta\Desktop\portfolio\src\scripts\motion\*`, `src\lib\pile-math.ts`, componentes Astro para el CSS) ya tiene implementadas y probadas estas recetas; las tareas las portan al contrato del paquete. Los parámetros están en el kit (`spencer/replication-catalog.json`, `money/motion-recipes.mjs`).

**Desviación de la spec:** la skill vive en `packages/motion-kit/skills/motion-kit/` (una sola copia, incluida en el paquete) en vez de `skills/` en la raíz; el playground no tiene interruptor de movimiento reducido (se prueba con la emulación de `prefers-reduced-motion` en `pnpm screens` y en las pruebas).

---

## Mapa de archivos

```
package.json, pnpm-workspace.yaml, .gitignore, .npmrc (workspace), README.md, NOTICE
.github/workflows/ci.yml, .github/workflows/release.yml
packages/motion-kit/
  package.json, tsconfig.json, tsup.config.ts, vitest.config.ts, registry.json, NOTICE
  bin/motion-kit.mjs
  scripts/build-css.mjs
  src/index.ts
  src/core/{gsap,reduced,loop,spring,math,pointer,scope,types}.ts
  src/recipes/spring-cards/{create-spring-cards.ts,spring-cards.css,README.md}
  src/recipes/curved-carousel/{create-curved-carousel.ts,carousel-math.ts,curved-carousel.css,README.md}
  src/recipes/pile/{create-pile.ts,pile-math.ts,pile.css,README.md}
  src/recipes/words/{create-words.ts,words.css,README.md}
  src/recipes/flow/{create-flow.ts,README.md}
  src/recipes/pop/{create-pop.ts,README.md}
  src/recipes/fit-text/{create-fit-text.ts,fit-text.css,README.md}
  src/recipes/stretch-footer/{create-stretch-footer.ts,stretch-footer.css,README.md}
  src/recipes/radial-menu/{create-radial-menu.ts,radial-menu.css,README.md}
  src/recipes/pill/{pill.css,README.md}
  src/css/{tokens.css,states.css}
  src/auto/{index.ts,auto-init.ts,parse-options.ts}
  src/react/{index.ts,use-recipe.ts,hooks.ts}
  skills/motion-kit/{SKILL.md,reference/recipes.md}
  test/{setup.ts,helpers.ts,math.test.ts,recipes.test.ts,auto.test.ts,react.test.tsx,cli.test.ts}
apps/playground/
  package.json, astro.config.mjs, tsconfig.json
  src/lib/recipes.ts, src/lib/placeholder.ts
  src/layouts/Layout.astro, src/pages/index.astro, src/pages/[recipe].astro
  src/demos/vanilla/*.astro, src/demos/react/*.tsx
scripts/screens.mjs
```

---

### Task 1: Workspace y paquete vacío

- [ ] Raíz: `package.json` (privado, `packageManager: pnpm@11.2.2`, scripts `build`, `test`, `typecheck`, `dev`, `screens`), `pnpm-workspace.yaml` (`packages/*`, `apps/*`, `allowBuilds: {esbuild: true, sharp: true}`), `.gitignore` (`node_modules`, `dist`, `.astro`, `screens/`).
- [ ] `packages/motion-kit/package.json`: nombre, `version 0.1.0`, `type: module`, `license: UNLICENSED`, `exports` (`.`, `./react`, `./auto`, `./css`, `./package.json`), `bin`, `files` (`dist`, `src`, `registry.json`, `bin`, `skills`, `NOTICE`), `sideEffects: ["**/*.css"]`, `peerDependencies` (`gsap >=3.13.0`, `react >=18` opcional), `publishConfig.registry`.
- [ ] devDependencies: `gsap@3.14.2 react@19 react-dom@19 @types/react @types/react-dom typescript@5.9 tsup@8 vitest jsdom @testing-library/react`.
- [ ] `tsconfig.json` estricto (`moduleResolution: bundler`, `jsx: react-jsx`, `lib: [dom, es2022]`, `noEmit`).
- [ ] `pnpm install` → OK.

### Task 2: Núcleo con pruebas

- [ ] Portar con pruebas primero (`test/math.test.ts` reúne las 20 pruebas del portfolio para `spring`, `math`, `carousel-math`, `pile-math`): fallan.
- [ ] `core/math.ts`, `core/spring.ts` idénticos al portfolio (imports sin extensión). `recipes/curved-carousel/carousel-math.ts`, `recipes/pile/pile-math.ts` idem.
- [ ] `core/types.ts`: `Instance`, `Cleanup`, `inert()` (instancia no-op) y `warnOnce(msg)`.
- [ ] `core/reduced.ts`: `reduced()`, `entrances()`, `MK_HEAD_SCRIPT`.
- [ ] `core/gsap.ts`: `registerMotion()` idempotente (no hace nada sin `window`), curvas `mk-signature`, `mk-flow`, `mk-close`, `ELASTIC`, marca `mk-ready` en `<html>`; reexporta `gsap`, `ScrollTrigger`, `SplitText`.
- [ ] `core/loop.ts` (`subscribe`, `whileVisible`), `core/pointer.ts` con conteo de referencias (`bindPointer() → release`), `core/scope.ts` (`createScope()` → `add`, `on`, `observe(observer)`, `timeout`, `dispose`).
- [ ] `vitest run` → PASS.

### Task 3: Recetas

Cada una: opciones con valores recuperados, `gsap.context()` + `scope`, `data-mk-ready`, camino reducido, `destroy()` que borra lo que puso. Fuente de comportamiento: archivo del portfolio indicado.

- [ ] `spring-cards` ← `hero-cards.ts` (variables `--mk-x`, `--mk-y`, `--mk-velocity`; CSS de inclinaciones de `Cover.astro`).
- [ ] `curved-carousel` ← `carousel.ts` (marca `data-mk-carousel` mientras vive; `--mk-x`, `--mk-t`; `next/prev/goTo/index`; `onSelect` por clic que no sea arrastre; CSS de `Work.astro`).
- [ ] `pile` ← `piles.ts` + `pileStyle(layer)` para generar `--mk-rot/--mk-px/--mk-py` (CSS de `Pile.astro`).
- [ ] `words` ← `words.ts` por instancia (`reveal`, `replace`); si el elemento no está renderizado al crear, divide al revelar (corrige el caso `<dialog>` cerrado).
- [ ] `flow` + `flowIn` ← `flow.ts`; `pop` ← `flow.ts` (`data-pop`).
- [ ] `fit-text` ← `fit-text.ts` por instancia (`refit`).
- [ ] `stretch-footer` ← `footer-stretch.ts` (phantom y título por opción o por atributo).
- [ ] `radial-menu` ← `ui/settings.ts` + CSS de `Settings.astro` (genérico, sin tema/idioma).
- [ ] `pill` ← `.pill` de `global.css`.
- [ ] `css/tokens.css` (curvas `linear()`, sombras, radio) y `css/states.css` (estados iniciales bajo `.mk-js:not(.mk-failed)` y `prefers-reduced-motion: no-preference`).
- [ ] `src/index.ts` exporta núcleo y `create*`.
- [ ] `test/recipes.test.ts`: por receta, crear sobre fixture → `data-mk-ready` (o equivalente) → `destroy()` → `outerHTML` normalizado igual al original; `words` en reducido no divide; `curved-carousel` en reducido: `goTo(2)` → `index === 2`; `radial-menu`: `toggle()` abre, Escape cierra.

### Task 4: Adaptadores

- [ ] `auto/parse-options.ts` (`data-mk-*` → opciones tipadas, ignora atributos de estado), `auto/auto-init.ts` (WeakMap de instancias, `only`, espera fuentes para `words`/`fit-text`, evento `mk:select`), `auto/index.ts`.
- [ ] `react/use-recipe.ts` (`useIsomorphicLayoutEffect`, instancia en ref, callbacks por ref), `react/hooks.ts` (9 hooks), `react/index.ts`.
- [ ] `test/auto.test.ts`: `autoInit` crea, idempotente, `destroy` restaura. `test/react.test.tsx`: montar → `data-mk-ready`; desmontar → atributo eliminado.

### Task 5: Build y CSS

- [ ] `tsup.config.ts`: entradas `index`, `auto/index`; entrada `react/index` con `banner: "'use client';"`; `dts`, `format: esm`, `external: [gsap, react]`.
- [ ] `scripts/build-css.mjs`: concatena `css/tokens.css`, `css/states.css` y la CSS de cada receta (orden de `registry.json`) en `dist/index.css`.
- [ ] `pnpm build` → `dist/` con `index.js`, `react/index.js` (empieza por `'use client'`), `auto/index.js`, `.d.ts`, `index.css`.

### Task 6: CLI

- [ ] `registry.json`: por receta `description`, `files` (entrada, CSS, README), `react` (hook).
- [ ] `bin/motion-kit.mjs` (sin dependencias): `list`, `add <r…> [--dir] [--react] [--force]` (sigue imports relativos desde los archivos de la receta, copia también `css/tokens.css` y `css/states.css`, excluye `*.test.*`), `skill [--global]`, `--help`.
- [ ] `test/cli.test.ts`: `add curved-carousel --react` en carpeta temporal copia `core/…`, `recipes/curved-carousel/…`, `react/use-recipe.ts`, `react/hooks.ts`; segundo `add` sin `--force` sale con código ≠ 0 y no cambia archivos; receta desconocida sale con 1.

### Task 7: Skill y documentación

- [ ] `skills/motion-kit/SKILL.md` (frontmatter + instalación + contrato + tabla de recetas con markup/opciones/ejemplos vanilla y React + reglas) y `reference/recipes.md` (parámetros y origen).
- [ ] README de cada receta, `README.md` raíz (instalación, `.npmrc`, Vercel, uso Astro/React, `add`, `skill`, publicación), `NOTICE`.

### Task 8: Playground y capturas

- [ ] `apps/playground` (Astro 6 + React, `@yewdielmartinez/motion-kit: workspace:*`), página índice y `[recipe].astro` con demo vanilla y React lado a lado; imágenes SVG generadas.
- [ ] `scripts/screens.mjs`: compila y sirve el playground, abre Edge/Chrome headless por CDP y guarda capturas de cada receta a 1440 y 390 px (y una pasada con movimiento reducido) en `screens/`.
- [ ] Revisar capturas; corregir lo que no coincida con el portfolio.

### Task 9: CI y publicación

- [ ] `.github/workflows/ci.yml` (push/PR: install, typecheck, test, build) y `release.yml` (tags `v*`: lo mismo + `pnpm --filter @yewdielmartinez/motion-kit publish --no-git-checks` con `NODE_AUTH_TOKEN: secrets.GITHUB_TOKEN`, `packages: write`).
- [ ] `gh repo create YewdielMartinez/motion-kit --private --source . --push`; tag `v0.1.0`; verificar que el workflow publica.
