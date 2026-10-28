# @yewdiel21/motion-kit

Motion toolkit for vanilla JavaScript, Astro and React/Next.js. GSAP recipes, accessible UI components, 19 Material 3 themes, CSS controls and optional WebGL effects.

[Live playground](https://motion-kit-playground.vercel.app) — vanilla and React examples for every component.

## Install

```sh
npm install @yewdiel21/motion-kit gsap
```

For React components, install React 18 or newer. The theme generator additionally requires `@material/material-color-utilities@^0.3.0`.

## Vanilla / Astro

```ts
import '@yewdiel21/motion-kit/css';
import { autoInit } from '@yewdiel21/motion-kit/auto';

const destroy = autoInit(document);
```

```html
<div class="mk-segmented" data-mk="tabs">
  <button data-mk-tab aria-selected="true">Today</button>
  <button data-mk-tab>Week</button>
  <span data-mk-indicator></span>
</div>
```

Call `destroy()` before replacing the DOM. Add `MK_HEAD_SCRIPT` from `/auto` inline to `<head>` when using entrance recipes, and `defineElements()` from `/elements` to register the `mk-*` custom elements.

## React / Next.js

```tsx
'use client';

import '@yewdiel21/motion-kit/css';
import { useRef } from 'react';
import { useTabs } from '@yewdiel21/motion-kit/react';

export function Tabs() {
  const ref = useRef<HTMLDivElement>(null);
  useTabs(ref);
  return (
    <div ref={ref} className="mk-segmented">
      <button data-mk-tab aria-selected="true">Today</button>
      <button data-mk-tab>Week</button>
      <span data-mk-indicator="" />
    </div>
  );
}
```

Hooks create the engine after mount and destroy it on unmount. Import themes separately from `/css/themes`, fonts from `/css/fonts`, and theme utilities from `/theme`.

## Copy source with the CLI

```sh
npx @yewdiel21/motion-kit list
npx @yewdiel21/motion-kit add tabs island drag-ruler --react --elements --dir src/motion-kit
npx @yewdiel21/motion-kit skill
```

The CLI copies the selected components, their dependencies and CSS. Each copied folder includes its README. It does not overwrite files without `--force`.

## Entry points

| Import | Contents |
|---|---|
| `@yewdiel21/motion-kit` | Factories, motion functions, easings and timing constants |
| `/auto` | Declarative `data-mk` initialization and head script |
| `/react` | Hooks and React components |
| `/elements` | Custom elements |
| `/theme` | Theme runtime and head script |
| `/theme/generate` | Optional Material 3 palette generator |
| `/gl` | Particle hero, liquid blend, matcap, shader grain and blur |
| `/css`, `/css/themes`, `/css/fonts` | Styles, theme palettes and font imports |

WebGL is optional. Keep accessible text and images in HTML; effects provide a fallback when graphics support is unavailable. Motion recipes respect reduced-motion preferences and return an idempotent `destroy()`.

Full component documentation and the playground source are in the [repository](https://github.com/YewdielMartinez/motion-kit). Each component README documents its markup, options and controls. License notices: `NOTICE`. License: `UNLICENSED`; all rights reserved.

## New in 0.11.0

Ten everyday components, each with a factory, a React component, a custom element, its own stylesheet (`/css/components/<name>.css`) and vanilla/React demos in the playground. Data, uploads and persistence stay in your app.

- `attachment`: file chooser and drop zone with accept/size/count validation, cards with progress and status, image previews revoked on removal.
- `skeleton`: text, avatar, image or card placeholders with pulse or shimmer; the region reports `aria-busy` and keeps real content hidden until loaded.
- `questionnaire`: native-form steps (text, single and multiple choice) with per-step validation, focus on the first invalid field and a single completion; built on `steps`.
- `code-block`: title, language, line numbers and copy with success/error feedback; code is always text.
- `context-menu`: right click, Menu key, Shift+F10 or long press; placed inside the viewport, built on `menu`, focus returns to the opener.
- `drawer`: left/right side panel or bottom sheet on the dialog engine, with focus, Escape and scroll locking.
- `link-preview`: resource card or hover preview from app-supplied metadata; only http(s)/relative links.
- `progress`: bar or ring, determinate or indeterminate.
- `range-slider`: single value or interval on native range inputs.
- `chart`: SVG line, area and grouped/stacked bars with pointer/touch/keyboard tooltip and an accessible table, no chart runtime.

`hover-card` now flips and shifts to stay inside the viewport and repositions on scroll and resize; its API is unchanged (plus `reposition()`). `Dialog` gains an optional `anchor` box and a `drawer` variant used by the new surfaces.

## New in 0.10.0

Nineteen entries, each with vanilla and React demos in the playground:

- **Components** (factory, React and custom element): `quantity`, `pagination`, `hover-card`, `input-otp`, `studio-dock`, `trailer`, `calendar` (month and week views with events, ARIA grid) and `slot-picker` (day and time slots for bookings; accepts lists, maps or promises and submits through a hidden input).
- **Recipes** (factory, hook and `autoInit()`): `joined-cta`, `image-zoom`, `font-cycle`, `thumbnail-nav`, `action-button`, `film-hero`, `editorial-reveal`, `weight-hover` (requires a variable font), `sticker`, `scroll-dock` and `local-clock`.
- **CSS control**: `.mk-status`, an availability pill with a pulsing dot.

All new entries return an idempotent `destroy()`, support the keyboard and respect reduced motion. No original assets from the reference sites are included.
