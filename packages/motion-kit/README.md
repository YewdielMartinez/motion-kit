# @yewdiel21/motion-kit

Motion toolkit for vanilla JavaScript, Astro and React/Next.js. GSAP recipes, accessible UI components, 19 Material 3 themes, CSS controls and optional WebGL effects.

[Live playground](https://motion-kit-playground.vercel.app) — vanilla and React examples for every component.

## New in 0.20.4

Dialogs, menus and drawers close faster and lighter on large panels, plus the fixes that showed up integrating them in a real app:

- **Close without a copy:** the `<dialog>` folds away itself, still in the top layer and ignoring input, and closes for real when its animation ends, as Melonmind's ModalHost does. No clone of the panel and no walk over every style sheet: in a 600-row panel with a 4× slower CPU, the click to close blocks 40–100 ms instead of 537–641 ms, and the animation is actually seen. Opening it again mid-close stops the close where it is.
- **`onAfterClose` and `mk:after-close`:** when the close animation has finished (`onClose` and `mk:closed` still come at once). On `Dialog.Root`, `Menu.Root` and `Drawer.Root`, always the latest function.
- **`closeContent: 'blur' | 'fade' | 'none'`** and **`shared`**: what the content does while it closes and whether `data-mk-shared` text travels. `animateContent: false` now also means no content effect on close.
- **Side panels and drawers** (`placement: 'side'`, `variant: 'drawer'`) skip the dearest effects by default: no backdrop blur, no 32 px content blur, no travelling text.
- **Fixes:** `destroy()` no longer calls `onClose` (a React StrictMode remount closed the dialog it rebuilt); a dialog reopened before the native `close` event arrived no longer reads as closed (`isOpen` false with the `<dialog>` open); `backdropVeil()` treats `blur(0px)` as no blur; open and close no longer make GSAP restyle a fixed surface's whole subtree twice to measure it.

```tsx
<Dialog.Root open={open} onOpenChange={setOpen} placement="side" onAfterClose={() => setPatient(null)}>
  <Dialog.Content>{/* expediente */}</Dialog.Content>
</Dialog.Root>
```

## New in 0.20.3

Smaller first loads, components that work out of the box in an app's tests, and fixes from integrating the kit in a real app:

- **One file per module in `dist`:** the engines no longer share one 1.2 MB chunk, so an app's bundler puts each component in the route that uses it (in a two-route test app the first load went from 508 kB to 199 kB, mostly React DOM). Imports and types are unchanged.
- **No `matchMedia` patch for tests:** `registerMotion()` no longer throws in jsdom (ScrollTrigger needed `window.matchMedia`); where it is missing, a query that matches nothing is installed.
- **Menus and dialogs opened by code:** they grow from the control pressed just before (also on iOS, where a tap does not focus it), or from the opener of the menu that control was in; `Menu.Root` and `Dialog.Root` take `anchor` (a ref or an element). A menu panel without items focuses its chosen control (swatch, radio), and phones allow menus up to the screen width.
- **`nav`:** the phone bar stays at the bottom whatever the markup order; pills keep their actions in the flow; the dock centres with auto margins; the rail's top spacing survives app resets.
- **`steps`:** `align="start"` and `--mk-steps-align` / `-justify` / `-width` for steps inside a page instead of the centred onboarding.
- **`theme-picker`:** `animateIn` (off inside a `<dialog>` by default), so a menu does not replay the balls on every open.
- **Fixes:** the `like-button` heart fills from its centre and its burst starts at the heart; `tag-input`, `multi-select` and `data-table` search inputs no longer draw the page's square focus outline.

```tsx
const options = useRef<HTMLButtonElement>(null);
<Menu.Root open={open} onOpenChange={setOpen} anchor={options} closeOnSelect={false}>
  <Menu.Content aria-label="Apariencia"><ThemePicker /></Menu.Content>
</Menu.Root>
```

## New in 0.20.2

Two components, each with a vanilla engine, a custom element and a React wrapper, plus composable tables, shared text that travels by word or letter, configuration for many components and integration fixes:

- **`save-status`:** an autosave indicator (unsaved changes, saving with a pulse, saved with a rolling relative time, error with retry). `track(promise)` and a debounced `schedule(fn)` drive it.
- **`async-state`:** one wrapper for loading, error with retry, empty and content, with a blur cross-fade and a gliding height; `run(promise)` picks the state.
- **`dialog`:** text marked `data-mk-shared` now travels into the dialog split by words or letters, or cross-fades into its larger version (`data-mk-shared-split`, `data-mk-shared-fade`, option `sharedSplit`).
- **`data-table`:** stacks into cards when it does not fit (`reflow`, `reflowAt`), swipe actions per row (`rowActions`), reorderable rows with a handle (`reorderable`, `onReorder`), and cells that render other kit components.
- **More options:** `add-to-cart` `variant="dot"`; `ai-mascot` jelly character with six palettes; `chat-background` aurora, mesh, dots, grid and plain variants with presets; size, variant, labels and `--mk-*` variables for `select`, `multi-select`, `tag-input`, `dialog`, `drawer`, `menu` and `data-table`.
- **Integration fixes:** recipe stylesheets in `dist/css/recipes/*` (and layered), `css/*.css` exports, theme `palettes` and `FONTS_URL` from `/theme`, `LoadingButton` forwards its ref, controlled `ActivityFeed` items, `SlotText` HTML and aria props, `nav` rail icon and spacing, centred `nav` dock, aligned `.mk-segmented`, and the React entry now tree-shakes per component.
- **Behaviour change:** `branch-nav` fills its container by default; use `width: 'fit-content'` and `maxWidth: 240` for the previous width.

```tsx
import { AsyncState, SaveStatus } from '@yewdiel21/motion-kit/react';

<SaveStatus ref={status} />                 // status.current?.schedule(() => save(text))
<AsyncState ref={list}>{rows}</AsyncState>  // list.current?.run(fetchRows())
```

## New in 0.20.1

Three components, each with a vanilla engine, a custom element and a React wrapper, and a new mode for `fuse-button`:

- **`lens-picker`:** pick an option by turning a camera lens ring: a 3D arc with depth of field, a tick scale, inertia on release, full keyboard and a cross-faded preview.
- **`ambient-bar`:** a floating tab bar that takes the light of what scrolls under it (an image, video or canvas), with a sliding, draggable pill, badges and hide-on-scroll.
- **`ai-mascot`:** a soft assistant character that breathes, blinks, follows the pointer and changes mood (listening, thinking, speaking, happy, error, asleep); while typing it melts into three bouncing dots.
- **`fuse-button` bloom:** `mode="bloom"` lets the content grow out of the button like a liquid (photos, people or options) as a stack, list or grid, with progress, success and secondary actions.

```tsx
import { AiMascot, LensPicker } from '@yewdiel21/motion-kit/react';

<LensPicker options={['24 mm', '35 mm', '50 mm', '85 mm']} defaultValue="50 mm" />
<AiMascot state="thinking" size={48} />
```

## New in 0.20.0

Eleven components, each with a vanilla engine, a custom element and a React wrapper:

- **Glass:** `liquid-glass` refracts what is behind it (a physical displacement map and a specular rim through an SVG backdrop filter in Chromium, a frosted fallback elsewhere); `glass-switch` is a glass toggle with a liquid thumb and a sun/moon variant.
- **Voice:** `voice-aura`, a living colour field rising from the bottom edge that listens (microphone), thinks or speaks (audio level), with speed and expressiveness.
- **Navigation:** `branch-nav` (a tree whose accent line draws itself to the active item), `blob-nav` (the selection leaps like a liquid) and `magnify-dock` (a desktop-style dock with magnification).
- **Actions:** `slide-confirm` (slide to pay), `fuse-button` (buttons that fuse into one and split again) and `stretch-slider` (an elastic slider with rubber-band resistance).
- **Surfaces:** `glow-card` (a light that follows the pointer and lights neighbouring borders) and `fade-content` (a blur-and-fade entrance on scroll).

```tsx
import { SlideConfirm, VoiceAura } from '@yewdiel21/motion-kit/react';

<SlideConfirm label="Slide to pay" onConfirm={() => pay()} />
<VoiceAura state="speaking" />
```

Improved: `input-otp` lands each digit on a spring, drains on error and, on success, fuses into one pill in the theme colour that then turns green with a check and «Correcto» (`successLabel`, `--mk-otp-success`); a filled slot is selected whole, so it can be replaced or deleted. `credit-card` identifies Visa, Mastercard, Amex and Discover with a brand colour wave.

Fixed: `hover-card` stays inside the viewport and any clipping container; `scroll-island` no longer draws over a hidden scroller; the indeterminate `progress` bar stays inside its track; `joined-cta` keeps equal spaces between its words; the `glass-switch` thumb follows the value at once (it used to wait for its wobble); a toaster inside a hidden panel still shows its toasts; `fit-text` refits when a web font arrives.

## Fixed in 0.19.1

- `pill-button` keeps SVG and `.mk-icon` icons within the 18 px slot and centred during hover.
- `scroll-island` measures section titles before constraining the capsule, so long titles remain readable with ellipsis when needed. Percentage-only mode remains available with `sections: false`.

## New in 0.19.0

`scroll-area` replaces the system scrollbar with the kit's own, while scrolling stays native (keyboard, touch, momentum, scroll snap, find in page).

- **At rest:** a 6 px pill that shows on hover or while scrolling and fades 0.9 s later.
- **Over the bar:** a tonal rail appears and the pill swells to 10 px on the swing curve.
- **Dragging:** the pill presses, takes the accent and follows the pointer with no delay.
- **Clicking the rail:** glides there, interrupted by the wheel, a touch or a key.
- **Extras:** edges with hidden content fade out, there is a horizontal bar, and an optional "back to top" pill pops in.

```tsx
import { ScrollArea } from '@yewdiel21/motion-kit/react';

<ScrollArea style={{ height: 320 }} label="Release notes" backToTop>…</ScrollArea>
```

Select, Dialog, Command Search, Code Block and Heatmap Chart now scroll under this bar instead of the grey system one. Reduced motion keeps every action. No new runtime dependencies.

## New in 0.18.0

Fifteen components join the Melonmind/Stepbro visual language: tonal surfaces, restrained accent, elastic press feedback, moving selections, short blur transitions and rolling values. Every entry includes a vanilla factory, React adapter, custom element, individual CSS and working examples.

| Family | Components |
| --- | --- |
| Forms | `stepper` (horizontal, vertical, compact, dots), `radio-group` (pill, card, list), `equalizer-slider`, `temperature-slider`, `rating-scale` (numbered, sentiment) |
| Surfaces | `notification-stack`, `bento-grid`, `scroll-preview-dock`, `sticky-header` |
| Motion and actions | `handwriting-text`, `particle-button`, `magnetize-button`, `badge-button`, `morphing-page-dots`, `not-found` |

The five 0.17 components were redesigned: Wheel Picker now projects rows around a 3D cylinder with real Y/Z depth and native touch inertia; Signature Pad, Drilldown Menu and the audio components share the kit's press, highlight and transition vocabulary. Waveform progress follows the actual media time; it does not fabricate audio analysis. No new runtime dependencies.

```tsx
import { Stepper, RadioGroup, TemperatureSlider } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';

<Stepper items={[{ label: 'Details' }, { label: 'Review' }]} variant="compact" />
<RadioGroup name="plan" items={[{ value: 'solo', label: 'Personal' }, { value: 'team', label: 'Team' }]} />
<TemperatureSlider name="temperature" defaultValue={22} min={16} max={30} />
```

Explore the [playground](https://motion-kit-playground.vercel.app), or copy an implementation with `npx @yewdiel21/motion-kit add stepper --react --elements`. Keep `destroy()`/React cleanup when replacing a component. Reduced motion retains every action; native form inputs provide keyboard, validation and submission.

## New in 0.17.0

Five reusable components with vanilla factories, React wrappers, custom elements, individual stylesheets and live examples:

| Component | Behavior |
| --- | --- |
| [Signature Pad](https://motion-kit-playground.vercel.app/signature-pad/) | Mouse, pen and touch input; undo/redo; normalized stroke data; transparent SVG/PNG export. |
| [Waveform Player](https://motion-kit-playground.vercel.app/waveform-player/) | Real audio playback, seek, playback speed and loading/error states. Supply your own waveform peaks. |
| [Voice Message Bubble](https://motion-kit-playground.vercel.app/voice-message-bubble/) | Incoming/outgoing audio messages with author, timestamp and delivery status. |
| [Drilldown Menu](https://motion-kit-playground.vercel.app/drilldown-menu/) | Nested actions, animated level changes, breadcrumbs and keyboard navigation. |
| [Wheel Picker](https://motion-kit-playground.vercel.app/wheel-picker/) | Native touch scrolling, mouse drag, keyboard selection, disabled options and form values. |

The components follow the active theme and respect reduced motion. No new runtime dependencies. Audio demos use an original synthesized test sound; the player does not request microphone access or analyze audio automatically.

```tsx
import { WheelPicker } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';

<WheelPicker items={['15 min', '25 min', '50 min']} name="duration" />
```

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
| `/css`, `/css/themes`, `/css/fonts` | Styles, theme palettes and font imports (the `.css` extension is accepted too: `/css/fonts.css`) |
| `/css/components/<name>`, `/css/recipes/<name>` | One stylesheet per component or per recipe with CSS (`slot-text`, `marquee`, `tabs`…) |
| `/css/layered`, `/css/layered/*` | The same styles inside `@layer motion-kit` (see below) |

## Overriding styles

Import `/css/layered` instead of `/css` and every kit rule lives in the `motion-kit` cascade layer. Any rule of yours outside that layer wins, whatever its specificity: a class, a Tailwind utility or a selector for an inner part (`[data-mk-stepper-step]`), with no `!important`. Each sheet has a layered twin: `/css/layered/tokens`, `/css/layered/components/<name>`, `/css/layered/themes/<id>`.

```css
@import '@yewdiel21/motion-kit/css/layered';
@import '@yewdiel21/motion-kit/css/layered/themes/oled';

.steps [data-mk-stepper-step] { padding: 0.5rem; border-radius: 12px; }
.steps { --mk-accent: #3c9a5f; }
```

With Tailwind v4, declare the order first so the kit sits above the reset and below the utilities:

```css
@layer theme, base, motion-kit, components, utilities;
@import 'tailwindcss';
@import '@yewdiel21/motion-kit/css/layered';
```

Global resets win too (`button { padding: 0 }` would strip the kit's buttons), so move them to a layer declared before `motion-kit`. That is why `/css` stays unlayered and remains the default.

## Importing by piece

`/css` is one file with everything. To load less, import the tokens, one theme and only what you use:

```css
@import '@yewdiel21/motion-kit/css/tokens';
@import '@yewdiel21/motion-kit/css/themes/oled';
@import '@yewdiel21/motion-kit/css/components/nav';
@import '@yewdiel21/motion-kit/css/recipes/slot-text'; /* a recipe with CSS needs its own sheet */
```

A recipe or component without its sheet renders unstyled (`SlotText` shows doubled letters). Layered twins exist for every sheet: `/css/layered/components/<name>`, `/css/layered/recipes/<name>`.

### Fonts

`/css/fonts` is a CSS `@import` of Google Fonts, which the browser finds late. For a faster first paint put this in the document head instead (and skip `/css/fonts`); the URL is exported as `FONTS_URL` from `/theme`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Geist+Mono:wght@100..900&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,100..700,0..1,0&display=swap">
```

### Icons

`MkIcon` / `iconSvg` only draw the handful of stroke icons the components use themselves (close, check, alert, info, send, mic, sparkle, grip…). `Nav`, `.mk-button`, `.mk-chip` and the other controls expect **Material Symbols Rounded** by ligature: `<span class="mk-icon">home</span>`, and the font comes from the `<link>` above (or `/css/fonts`). Without the font the icon name shows as text. Any other icon set works if you pass an `<svg>` instead: size it with `--mk-nav-icon-size`.

### Theme palettes as data

`THEMES` lists id, name and seed. `palettes` (from `/theme`) holds every theme's 37 colour roles: `palettes.purple.dark['primary']`, `palettes['modern-1'].light.surface`. Use them for native shells, canvas, charts or design tokens.

### SVG and tokens

`fill="var(--mk-accent)"` does not work: presentation attributes do not resolve `var()`. Use a style: `<path style={{ fill: 'var(--mk-accent)' }} />`, a class (`fill: var(--mk-accent)` in CSS) or `fill="currentColor"` with `color: var(--mk-accent)`.

WebGL is optional. Keep accessible text and images in HTML; effects provide a fallback when graphics support is unavailable. Motion recipes respect reduced-motion preferences and return an idempotent `destroy()`.

Full component documentation and the playground source are in the [repository](https://github.com/YewdielMartinez/motion-kit). Each component README documents its markup, options and controls. License notices: `NOTICE`. License: `UNLICENSED`; all rights reserved.

## New in 0.14.0

Twenty-two application components with GSAP microinteractions, each with a factory, a React component, a custom element, its own stylesheet, a Spanish README and vanilla/React demos:

- Overlays and feedback: `tooltip` (automatic placement, an arrow that tracks its anchor), `popover` (an anchored, interactive panel that grows out of its trigger), `loading-button` (loading, success and error with a width glide), `empty-state` (drawn illustrations with an idle loop), `breadcrumb` (folds its middle into "…", glides when the path changes).
- Data at a glance: `stat-card` (a counted figure, trend badge, sparkline and target), `chart-tooltip` (a rich tooltip linked to `chart` or standalone).
- Inputs: `multi-select` (chips and search), `tag-input` (autocomplete and validation), `date-time-picker` (date and time in one field), `filter-builder` (conditions and nested AND/OR groups).
- Structures: `timeline`, `activity-feed` (live entries behind a "novedades" pill), `tree-view` (three-state checks, search, lazy children), `file-explorer` (tree, breadcrumb, list/grid, drag-and-drop), `json-viewer` (typed values, copy, flashes on new data), `virtual-list` (thousands of rows, measured heights, a position pill).
- Layout and data: `resizable-panel` (draggable separators with a rubber band and snap-to-collapse), `split-view`, `data-table` (sorting, search, filters, selection with bulk actions, pagination, row menus, columns), `editable-table` (in-place editing, validation and saving), `rich-text-editor` (toolbar, Markdown shortcuts, safe paste, links, counter).

New helpers: `place`, `matchesFilter`, `describeFilter`, `relativeTime`, `dayLabel`, `findNode`, `toggleCheck`, `searchTree`, `formatSize`, `sortEntries`, `createSizes`, `jsonPath`, `normaliseSizes`, `sanitizeHtml`, `toDateTimeValue`. `chart` gains an optional built-in tooltip and richer `mk:select` details; `breadcrumb` keeps a crumb that turns into a link in place.

## New in 0.13.0

Seven input components with GSAP microinteractions, each with a factory, a React component, a custom element, its own stylesheet and vanilla/React demos:

- `color-slider`: one channel (hue, saturation, brightness, lightness, red, green, blue, alpha) on a native range; gradient track, round thumb that grows when grabbed and a colour loupe.
- `color-area`: saturation × brightness square with drag, keyboard (two labelled ranges) and the same loupe.
- `color-field`: hex / rgb() / hsl() text with a live swatch; invalid input shakes and reverts.
- `color-picker`: a swatch button that grows into a panel (area, hue, alpha, field, presets, eyedropper), or the panel inline.
- `time-field`: segmented time (24 h or a.m./p.m.); digits roll, a focus pill glides, min/max validation.
- `range-calendar`: one or two months; two-click range with hover preview, a band that wipes in, unavailable days, full keyboard.
- `date-range-picker`: two segmented dates and a calendar popover that grows out of its button; presets and inline errors.

`command-search` now grows out of the button that opened it and folds back into it. New helpers: `parseColor`, `formatColor`, `toHex`, `toHsva`, `luminance`, `parseTime`, `formatTime`, `toRange`, `rangeKeys`.

## New in 0.12.0

Ten microinteraction components on the Melon Mind design line (neutral surfaces, sparse accent, glass and GSAP curves), each with a factory, a React component, a custom element, its own stylesheet and vanilla/React demos. All of them respect reduced motion.

- `credit-card`: the card fills in as you type (characters roll in, a frame follows the active field), detects the brand, checks Luhn and expiry, and turns over in 3D for the CVC.
- `command-search`: Ctrl/⌘ K palette with fuzzy matching, marked matches, groups, arrows and Enter; an `href` navigates unless `mk:select` is cancelled.
- `hold-confirm`: the button itself fills while held (pointer or Space/Enter); releasing early cancels, completion pops a check.
- `image-preview`: thumbnails open into a dialog that grows from the picture; arrows, swipe, double-click zoom, drag down or Escape to close.
- `like-button`: heart that squashes and pops with particles; the count rolls.
- `notification-bell`: the bell swings, the badge pops and a message rises beside it on the side with room.
- `password-strength`: four-segment meter, live rule checklist and show/hide toggle; can require a score through native validity.
- `scratch-card`: metallic canvas cover scratched with a finger or mouse; reveals at a threshold with confetti, plus a keyboard Reveal button.
- `star-rating`: native radios with hover preview, pop and sparkles; half stars when read-only.
- `swipe-actions`: rows slide to show actions on both sides; a long swipe runs the primary action, keyboard reaches every action.

Shared motion helpers are exported: `press`, `blurIn`, `blurOut`, `collapse`, `shake`, `ringPulse`, `burst` and `rollDigits`, plus the `click`, `playful`, `pop`, `wipe` and `shake` curves in `EASE`.

The 0.11 entries follow the same line: `code-block` is a dark editor with built-in syntax highlighting (ts/js/jsx, json, css, html/xml, shell) and `highlightLines`; `link-preview` adds a `row` variant; `progress` and `range-slider` glide between values; `chart` defaults to a monochrome single series with an end-value pill (`axis` and `endLabel` options) and animates its first draw and data updates; `hover-card`, `attachment`, `skeleton` and `questionnaire` adopt the glass and surfaces with tighter radii. Counts and ratings format numbers in the page language.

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

## Controles y gráficos · 0.15.0

- `pill-button`: el fondo de la píldora se reúne junto al icono; también tiene una variante inversa.
- `toolbar`: selector elástico tipo slime, orientación vertical u horizontal y etiquetas que siguen la selección.
- `bidirectional-slider`: volumen, balance o ajustes alrededor de un origen, con teclado y burbuja de valor.
- `orbit-menu`: acciones alrededor de un botón central, con entrada escalonada, foco y Escape.
- `voice-dots`: espera, escucha, pensamiento y habla; sigue un `MediaStream`, audio/video o niveles de tu aplicación.
- `chart`: línea, área, barras, combinación por serie y áreas por rangos con `lowerValues`.
- `pie-chart`, `radar-chart`, `radial-chart`, `sankey-chart` y `heatmap-chart`: datos animados, tooltips, selección por teclado y tablas accesibles.

Cada pieza incluye factory vanilla, custom element, componente React, estilos individuales, documentación y demos interactivas. Los gráficos nuevos comparten los tokens de color y actualizan sus datos sin desmontarse. Las animaciones respetan `prefers-reduced-motion`.

```tsx
import '@yewdiel21/motion-kit/css';
import { PillButton, Toolbar, VoiceDots, Chart, PieChart } from '@yewdiel21/motion-kit/react';
```

Los cambios de 0.15 también incluyen `select`, `add-to-cart` y `scroll-island`, que ya estaban implementados antes de esta continuación.

## New in 0.16.0

Pill bars, capacity tracks, spotlight/gradient fills, stacked capsules and smooth range curves extend Chart. RadialChart gains segmented gauges and percentage centers. AddToCart and ScrollIsland now have complete, interactive Vanilla/React playground demos; ScrollIsland also supports a persistent rail and AddToCart synchronizes controlled counts.
