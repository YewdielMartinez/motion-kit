# motion-kit v0.1 — base + recetas Spencer

Fecha: 2026-10-16
Estado: diseño aprobado, pendiente de plan

## Objetivo

Sacar las animaciones del portfolio a un paquete privado reutilizable, `@yewdielmartinez/motion-kit`, que funcione igual en Astro/HTML y en React/Next.js, que se pueda instalar como dependencia o copiar como código propio, y que Claude pueda aplicar en cualquier proyecto a través de una skill.

Esta es la fase 1 de 4:

| Fase | Contenido |
|---|---|
| **v0.1 (esta spec)** | Repo, núcleo, API vanilla y React, comando `add`, playground, skill, recetas Spencer + palabras, flow, pop y fit-text |
| v0.2 | Stepbro núcleo: morph botón→diálogo (portfolio + Kayro con elementos compartidos), indicador de tabs, contador, reflow con Flip |
| v0.3 | Stepbro avanzado desde Kayro: chat, ventana líquida, toasts, arrastrar para cerrar, ventana flotante, slot-text |
| v0.4 | Adopción: el portfolio y Kayro consumen el paquete |

Criterios de éxito de v0.1:

- Cada receta se usa en Astro con un atributo `data-mk` y en React con un hook, con el mismo resultado visual que hoy tiene el portfolio.
- `npx motion-kit add <receta>` copia la receta y su núcleo a otro proyecto y compila sin tocar imports.
- `pnpm test` pasa (matemática, recetas en jsdom, hooks de React) y el playground muestra cada receta en ambas versiones.
- Un tag `v0.1.0` publica el paquete en GitHub Packages desde GitHub Actions.
- Ninguna receta toca `window` al importarse; todas respetan `prefers-reduced-motion` y su `destroy()` deja el DOM como estaba.

Fuera de alcance en v0.1: morph de diálogo y demás recetas Stepbro (v0.2–v0.3), Vue/Angular, i18n del portfolio, componentes React con markup propio (solo hooks), changesets.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Distribución | Paquete npm **y** copia de código (`add`) desde la misma fuente |
| Frameworks | React/Next.js y Astro/HTML vanilla |
| Arquitectura | Un solo paquete: núcleo TS independiente + adaptadores finos por subruta |
| Nombre | `@yewdielmartinez/motion-kit` |
| Registro | GitHub Packages (privado), publicado por GitHub Actions al crear un tag |
| Repo | `C:\Users\venta\Desktop\motion-kit`, privado, workspace pnpm |
| Prefijo | Clases `mk-`, atributos `data-mk`, variables CSS `--mk-` |

## Estructura del repositorio

```
motion-kit/
  package.json                 workspace raíz (scripts: build, test, dev, screens)
  pnpm-workspace.yaml          packages/*, apps/*
  packages/motion-kit/
    package.json               @yewdielmartinez/motion-kit
    tsup.config.ts
    registry.json              recetas → archivos, núcleo que usan, CSS, hook
    bin/motion-kit.mjs         CLI sin dependencias (Node ≥ 18)
    src/
      index.ts                 exporta núcleo + todas las create*
      core/                    gsap.ts, loop.ts, spring.ts, math.ts, pointer.ts, reduced.ts, types.ts
      recipes/
        spring-cards/          create-spring-cards.ts, spring-cards.css, README.md
        curved-carousel/       create-curved-carousel.ts, carousel-math.ts(+test), curved-carousel.css, README.md
        pile/                  create-pile.ts, pile-math.ts(+test), pile.css, README.md
        words/                 create-words.ts, words.css, README.md
        flow/                  create-flow.ts, README.md
        pop/                   create-pop.ts, README.md
        fit-text/              create-fit-text.ts, fit-text.css, README.md
        stretch-footer/        create-stretch-footer.ts, stretch-footer.css, README.md
        radial-menu/           create-radial-menu.ts, radial-menu.css, README.md
        pill/                  pill.css, README.md
      react/                   use-recipe.ts + un hook por receta; 'use client'
      auto/                    auto-init.ts
      css/                     tokens.css, states.css, index.css (importa todo)
    test/                      setup.ts (stubs jsdom), *.test.ts(x)
  apps/playground/             Astro 6 + @astrojs/react, depende de workspace:*
  skills/motion-kit/           SKILL.md + reference/recipes.md
  scripts/screens.mjs          capturas del playground vía CDP (Edge headless)
  .github/workflows/release.yml
  NOTICE, README.md
  docs/specs/, docs/plans/
```

Regla para que `add` funcione sin reescribir imports: dentro de `src/` solo hay imports **relativos** entre archivos del paquete y del paquete `gsap`; nada de alias.

## Núcleo (`src/core`)

Portado del portfolio (`src/scripts/motion/*`), con las pruebas que ya existen.

| Módulo | Interfaz |
|---|---|
| `gsap.ts` | `registerMotion()` idempotente: registra ScrollTrigger, SplitText, CustomEase y crea las curvas `mk-signature` (`M0,0 C0.308,0.19 0.107,0.633 0.288,0.866 0.382,0.987 0.656,1 1,1`), `mk-flow` (`M0,0 C0.25,0.1 0.25,1 1,1`), `mk-close` (`.56,.27,0,1`). Exporta `ELASTIC = 'elastic.out(1, 0.45)'` y reexporta `gsap`, `ScrollTrigger`, `SplitText`. |
| `reduced.ts` | `reduced()` (media query, `false` en SSR) y `entrances()` = `!reduced() && !html.classList.contains('mk-failed')`. |
| `loop.ts` | `subscribe(fn) → unsubscribe` sobre `gsap.ticker` con `dt = min(Δms / (1000/60), 3)`; `whileVisible(el, fn, rootMargin) → stop`. |
| `spring.ts` | `createSpring(stiffness = .05, friction = .8)` → `{ current, target, velocity, update(dt) }`. |
| `math.ts` | `clamp`, `lerp`, `damp`, `wrap`, `mapRange`. |
| `pointer.ts` | `bindPointer()`, `pointer`, `takeMovement()`. |
| `types.ts` | `interface Instance { destroy(): void }`. |

Ninguna función accede a `window`/`document` al importarse; lo hacen al llamarse. Toda receta llama a `registerMotion()` al crearse.

## Contrato de receta

```ts
createX(root: HTMLElement, options?: XOptions): XInstance // XInstance extends Instance
```

- Crea sus tweens dentro de un `gsap.context()` y sus observers/listeners con un registro propio; `destroy()` revierte el contexto (incluidos SplitText y ScrollTrigger), desconecta observers, quita listeners y borra los atributos y variables `--mk-*` que puso. Llamarlo dos veces no falla.
- Con `reduced()`: sin resortes, sin inercia ni blur; el contenido queda visible en su estado final.
- Marca `data-mk-ready` en el root cuando sus estados iniciales están puestos (la CSS de estados iniciales depende de ello).
- El markup lleva `data-mk="<receta>"` también en React: los estados iniciales de `states.css` se aplican por ese atributo antes de hidratar, lo que evita el destello en SSR. Los hooks no lo exigen, pero la skill y los README lo indican siempre.
- Opciones con valores por defecto iguales a los parámetros recuperados (abajo).

### Recetas v0.1

| Receta | Markup mínimo | Opciones (por defecto) | Controles |
|---|---|---|---|
| `spring-cards` | root con hijos `[data-mk-card]`, cada uno con `.mk-card__shadow` y la imagen | `initialOffset 100`, `releaseAfter 100` ms, `push .4`, `falloff 6`, `damping .9`, `stiffness .05`, `friction .8`, `entrance true`, `stagger .08`, `delay .4` | `destroy` |
| `curved-carousel` | root con hijos `[data-mk-slide]` | `friction .85`, `throwBoost 2`, `wheel .2`, `tapDistance 6`, `startIndex 0`, `onSelect(index, slide)` | `next()`, `prev()`, `goTo(i)`, `index` |
| `pile` | root `.mk-pile` con capas `.mk-pile__layer > .mk-pile__media`; utilidades `pileLayers(count, seed)` para el estilo | `threshold .25` | `destroy` |
| `words` | cualquier elemento con texto | `by 'words' \| 'chars'`, `trigger 'scroll' \| 'load' \| 'manual'`, `start 'top 88%'`, `duration .8`, `stagger .1` (chars `.06`) | `reveal(delay?)`, `replace(mutate)` |
| `flow` | contenedor; anima sus hijos | `y 20`, `blur 16`, `duration .5`, `stagger .05`, `trigger 'scroll' \| 'load' \| 'manual'` | `play()`; util `flowIn(targets, opts)` |
| `pop` | cualquier elemento | `scale .7`, `duration 1.1` | `destroy` |
| `fit-text` | elemento de una línea | `safety .995` | `refit()` |
| `stretch-footer` | root = footer fijo, `[data-mk-phantom]` (hermano al final del flujo), `[data-mk-footer-title]` dentro | `lambda .9` | `destroy` |
| `radial-menu` | root con `[data-mk-toggle]` y opciones `[data-mk-item]` (con `--mk-i`) | `radius '3.6rem'`, `startAngle 1.5708`, `spacing .9`, `closeOnOutside true` | `open()`, `close()`, `toggle()` |
| `pill` | `.mk-pill` | — (solo CSS) | — |

Parámetros físicos y CSS: los del catálogo `Stepbro - Kit de replicacion/spencer/replication-catalog.json` y los de Stepbro `money/motion-recipes.mjs` (flow). Cada `README.md` de receta los repite con su origen.

## CSS (`src/css` y CSS por receta)

- `tokens.css`: `--mk-ease-elastic`, `--mk-ease-elastic-hover` (curvas `linear()` de Spencer), `--mk-shadow`, `--mk-shadow-soft`, `--mk-radius-card`. Variables sobrescribibles por el proyecto.
- `states.css`: estados iniciales bajo `@media (prefers-reduced-motion: no-preference)` y `.mk-js:not(.mk-failed)` para `[data-mk]:not([data-mk-ready])`. Sin `.mk-js` (sin JS) todo se ve.
- `index.css` importa tokens, estados y la CSS de cada receta. Se usa como `@yewdielmartinez/motion-kit/css`.
- Snippet exportado `MK_HEAD_SCRIPT` (string) para el `<head>`: añade `mk-js` y, si en 2.5 s nadie añadió `mk-ready` al `<html>`, añade `mk-failed`. `autoInit()` y el primer `create*` marcan `mk-ready`.

## Adaptador vanilla / Astro (`src/auto`)

`autoInit(root = document, { only?: RecipeName[] }) → () => void`

- Recorre `[data-mk]` dentro de `root`, crea la receta indicada por el valor y devuelve una función que destruye todas.
- Opciones desde atributos `data-mk-<opción>` en kebab-case, convertidas a número/booleano cuando aplica (`data-mk-trigger="load"`, `data-mk-friction=".85"`).
- `curved-carousel` en modo auto emite `CustomEvent('mk:select', { detail: { index, slide }, bubbles: true })`.
- Espera `document.fonts.ready` (máx. 1.5 s) antes de crear `words` y `fit-text`.
- Idempotente: no vuelve a crear sobre un root que ya tiene instancia.

## Adaptador React (`src/react`)

- Archivo de entrada con `'use client'`.
- `useRecipe(ref, factory, options, deps)`: crea en `useIsomorphicLayoutEffect`, destruye al desmontar o al cambiar `deps`, guarda la instancia en un ref y lo devuelve.
- Un hook por receta con su tipo: `useSpringCards`, `useCurvedCarousel`, `usePile`, `useWords`, `useFlow`, `usePop`, `useFitText`, `useStretchFooter`, `useRadialMenu`.
- Callbacks (`onSelect`) se leen desde un ref para no recrear la receta en cada render.
- `react` es `peerDependency` opcional (`peerDependenciesMeta`).

## CLI (`bin/motion-kit.mjs`)

- `motion-kit list`: recetas disponibles con descripción.
- `motion-kit add <receta…> [--dir src/motion-kit] [--react] [--force]`: lee `registry.json`, copia los archivos de la receta, el núcleo que usa y, con `--react`, su hook, conservando la estructura (`core/`, `recipes/<r>/`, `react/`) para que los imports relativos sigan valiendo. No sobrescribe sin `--force`. Al final imprime qué importar (`gsap`, CSS) y que `gsap` debe estar instalado.
- `motion-kit skill [--global]`: copia `skills/motion-kit/` a `.claude/skills/motion-kit/` del proyecto (o a `~/.claude/skills/` con `--global`).
- Copia desde los archivos del propio paquete instalado (`src/`, `skills/`), así que funciona sin red aunque el paquete sea privado. Se ejecuta con `npx motion-kit …` cuando el paquete está instalado, o `pnpm dlx @yewdielmartinez/motion-kit …`.

## Build y paquete

- tsup: ESM + `.d.ts` para `src/index.ts`, `src/react/index.ts`, `src/auto/index.ts`; CSS concatenada a `dist/index.css`.
- `exports`: `.`, `./react`, `./auto`, `./css` (→ `dist/index.css`), `./package.json`.
- `files`: `dist`, `src`, `registry.json`, `bin`, `skills` (copiado en `prepack`), `NOTICE`.
- `sideEffects: ["**/*.css"]`; `peerDependencies`: `gsap >=3.13`, `react >=18` (opcional).
- `publishConfig.registry`: `https://npm.pkg.github.com`.

## Pruebas

- vitest con entorno jsdom; `test/setup.ts` define `matchMedia`, `IntersectionObserver`, `ResizeObserver` y `document.fonts.ready` falsos.
- Matemática: pruebas de `spring`, `math`, `carousel-math`, `pile-math` (las 20 actuales del portfolio).
- Por receta: crear sobre un fixture, comprobar `data-mk-ready`; `destroy()` y comparar el `outerHTML` con el original; con `matchMedia('(prefers-reduced-motion: reduce)')` = true, el contenido queda visible sin splits.
- React (`@testing-library/react`): montar y desmontar cada hook; la instancia existe tras montar y `destroy` se llama al desmontar.
- CLI: `add curved-carousel --react` en una carpeta temporal produce los archivos esperados; un segundo `add` sin `--force` no sobrescribe.
- Visual: `pnpm screens` levanta el playground y guarda capturas de cada receta (vanilla y React) a 1440 y 390 px.

## Playground (`apps/playground`)

- Astro 6 + `@astrojs/react`, depende de `@yewdielmartinez/motion-kit: workspace:*`.
- Índice con la lista de recetas; una página por receta con la versión vanilla (`data-mk` + `autoInit`) y la versión React (isla con el hook), lado a lado, y un interruptor de movimiento reducido para probar.
- Imágenes de ejemplo: SVG generados en el propio playground (bloques de color y tipografía con el nombre de un proyecto ficticio); sin material de terceros.

## Skill de Claude (`skills/motion-kit`)

- `SKILL.md` con frontmatter (`name: motion-kit`, descripción con disparadores: "animaciones de Spencer", "carrusel curvo", "cards con resorte", "footer que se estira", etc.).
- Contenido: cómo instalar (paquete o `add`), contrato de receta, tabla de recetas con markup mínimo, opciones y ejemplo vanilla/React, reglas (movimiento reducido, `destroy`, no tocar `window` al importar) y cuándo preferir cada receta.
- `reference/recipes.md`: parámetros completos y su origen (sin código de terceros).

## Publicación

- `.github/workflows/release.yml`: en `push` de tags `v*`: pnpm install, test, build, `pnpm publish --filter @yewdielmartinez/motion-kit` con `NODE_AUTH_TOKEN = GITHUB_TOKEN` y `permissions: packages: write`.
- README con la configuración del consumidor: `.npmrc` con `@yewdielmartinez:registry=https://npm.pkg.github.com` y `//npm.pkg.github.com/:_authToken=${NPM_TOKEN}`; en Vercel, variable de entorno `NPM_TOKEN` (token clásico con `read:packages`).
- Crear el repo remoto privado (`gh repo create YewdielMartinez/motion-kit --private`) y el primer push se hacen solo con confirmación explícita.

## Créditos y licencia

- Repo privado, sin licencia pública (`UNLICENSED` en `package.json`).
- `NOTICE`: las recetas reimplementan parámetros observados en spencergabor.com y en las apps Tasks/Money de Stepbro (vía REA), y reutilizan código propio de Kayro (Apache-2.0, mismo autor). No incluye código ni archivos de esos sitios; el kit de replicación queda fuera del repo.

## Manejo de errores

- `create*` con un root nulo o sin los hijos requeridos: devuelve una instancia inerte (`destroy` no-op) y avisa una vez con `console.warn('[motion-kit] …')` en desarrollo.
- Opciones fuera de rango se acotan (`clamp`) en lugar de fallar.
- CLI: receta desconocida → lista las disponibles y sale con código 1; destino existente sin `--force` → avisa y no escribe.
