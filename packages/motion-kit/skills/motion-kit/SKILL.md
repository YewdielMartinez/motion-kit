---
name: motion-kit
description: Apply Yewdiel's motion recipes (@yewdielmartinez/motion-kit) in any web project — spring cards pushed by the pointer, curved inertia carousel, rotated project piles, elastic word reveals, flowIn, pop, fit-text, stretching footer, radial menu and pill buttons, for Astro/HTML (data-mk + autoInit) or React/Next.js (hooks). Use when the user asks for "las animaciones de Spencer", "carrusel curvo", "cards con resorte", "palabras elásticas", "footer que se estira", "menú radial", "flowIn de Stepbro", "motion-kit", or wants the portfolio's animations in another project.
---

# motion-kit

Recipes recovered from spencergabor.com and Stepbro, rewritten as a framework-agnostic package. Every recipe is `createX(root, options) → { destroy, …controls }` on GSAP; `autoInit()` and the React hooks only wrap those functions.

## 1. Install (pick one)

**Package** (private, GitHub Packages):

```ini
# .npmrc in the project (and NPM_TOKEN in Vercel / CI)
@yewdielmartinez:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

```sh
npm i @yewdielmartinez/motion-kit gsap
```

**Copy the code** (editable, no runtime dependency on the package):

```sh
npx motion-kit add curved-carousel spring-cards --react --dir src/motion-kit
```

`add` copies the recipe, only the core files it imports, `css/tokens.css`, `css/states.css` and (with `--react`) the hook. Imports are relative, so nothing needs rewriting. `gsap` must be installed.

## 2. Wire it once

1. CSS: `import '@yewdielmartinez/motion-kit/css'` (package) or the copied `css/*.css` + recipe CSS.
2. Head: inline `MK_HEAD_SCRIPT` (exported by the package / `core/reduced.ts`) in `<head>`. It adds `.mk-js` so entrance states start hidden, and `.mk-failed` if no recipe ran within 2.5 s.
3. Start recipes:
   - **Astro / HTML**: put `data-mk="<recipe>"` on elements and call `autoInit()` once (`import { autoInit } from '@yewdielmartinez/motion-kit/auto'`). Options: `data-mk-<option>` in kebab-case. Several recipes per element: `data-mk="fit-text words"`.
   - **React / Next.js**: `const ref = useRef(null); useCurvedCarousel(ref, { onSelect })` from `@yewdielmartinez/motion-kit/react` (already `'use client'`). Still add `data-mk="<recipe>"` to the markup so the hidden entrance state applies before hydration (no flash).

## 3. Recipes

| Recipe | Markup | Key options (defaults) | Controls |
|---|---|---|---|
| `spring-cards` | root with `[data-mk-card]` children, each with `.mk-card__shadow` + image | `push .4`, `falloff 6`, `initialOffset 100`, `stiffness .05`, `friction .8`, `stagger .08`, `delay .4` | — |
| `curved-carousel` | root with `[data-mk-slide]`; optional `.mk-carousel__media`, `.mk-carousel__title` | `friction .85`, `throwBoost 2`, `wheel .2`, `startIndex 0`, `onSelect(i, slide)` (auto: `mk:select` event) | `next()`, `prev()`, `goTo(i)`, `index` |
| `pile` | `.mk-pile > .mk-pile__stack > .mk-pile__layer > .mk-pile__media`; back layers styled with `pileStyle(pileLayers(n, seed)[i])` | `threshold .25` | — |
| `words` | any text element | `by 'words'\|'chars'`, `trigger 'scroll'\|'load'\|'manual'`, `duration .8`, `stagger .1` | `reveal()`, `replace(mutate)` |
| `flow` | container; its children animate | `y 20`, `blur 16`, `duration .5`, `stagger .05`, `trigger` | `play()`; `flowIn(targets)` |
| `pop` | any element | `scale .7`, `duration 1.1`, `trigger` | `play()` |
| `fit-text` | one-line element inside a parent | `safety .995` | `refit()` |
| `stretch-footer` | `footer[data-mk="stretch-footer"]` containing `[data-mk-footer-title]`, plus a `[data-mk-phantom]` spacer after `<main>` | `lambda .9` | — |
| `radial-menu` | root with `[data-mk-toggle]` and `[data-mk-item]` direct children | `radius '3.6rem'`, `startAngle 1.5708`, `spacing .9` | `open()`, `close()`, `toggle()`, `isOpen` |
| `pill` | `.mk-pill` button, `.mk-stretch` link | CSS only | — |

Full markup examples: each recipe's `README.md` in the package (`src/recipes/<name>/README.md`). Parameters and their origin: [reference/recipes.md](reference/recipes.md).

## 4. Rules

- Call `destroy()` when the element leaves (hooks and `autoInit()`'s returned function do it). Never leave instances running on removed nodes.
- Respect reduced motion: recipes already show the final state under `prefers-reduced-motion: reduce`; do not add motion outside them without the same check (`reduced()`).
- Text that changes (language switch): use `words.replace(() => …)` and `fit.refit()` instead of re-creating.
- Elements inside a closed `<dialog>`: create `words` with `trigger: 'manual'` and call `reveal()` right after `showModal()`.
- `stretch-footer` needs the page content above it: `main { position: relative; z-index: 1; background: <page colour> }`.
- Prefer one recipe per job; do not stack `flow` and `words` on the same element.
- Override look with CSS variables (`--mk-ease-elastic`, `--mk-shadow`, `--mk-radius-card`, `--mk-surface`, `--mk-slide-w`, `--mk-pill-bg`…), not by editing recipe code.

## 5. Choosing

- Hero with project images → `spring-cards` + a giant `fit-text words` title.
- Featured projects → `curved-carousel`; full archive → grid of `pile`.
- Section headings → `words`; paragraphs and lists → `flow`; single photo → `pop`.
- Settings / quick actions in a corner → `radial-menu`.
- Last screen of a one-pager → `stretch-footer`.
