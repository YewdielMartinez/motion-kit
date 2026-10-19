# Design line (Stepbro)

Values from the Stepbro replication kit (`tasks/source/frontend.css`, `tasks/themes/theme.{light,dark}-*.css`, runtime observations of 2026-10-13). Colour values are reproduced; no Stepbro code is shipped.

## Colour

Every theme defines the 37 Material 3 roles `--md-sys-color-<role>` in light and dark:
background, on-background, surface, surface-dim, surface-bright, surface-container-lowest, -low, (plain), -high, -highest, on-surface, surface-variant, on-surface-variant, inverse-surface, inverse-on-surface, outline, outline-variant, shadow, scrim, surface-tint, primary, on-primary, primary-container, on-primary-container, inverse-primary, secondary, on-secondary, secondary-container, on-secondary-container, tertiary, on-tertiary, tertiary-container, on-tertiary-container, error, on-error, error-container, on-error-container.

Semantic layer (declared on `:root` and every `[data-mk-theme]`):

| `--mk-*` | Role |
|---|---|
| `bg` | background |
| `surface` | surface |
| `surface-1` … `surface-5` | surface-container-lowest, -low, container, -high, -highest |
| `text` / `muted` | on-surface / on-surface-variant |
| `accent` / `on-accent` | primary / on-primary |
| `accent-soft` / `on-accent-soft` | primary-container / on-primary-container |
| `secondary-soft` / `on-secondary-soft` | secondary-container / on-secondary-container |
| `outline` / `outline-soft` | outline / outline-variant |
| `error` / `on-error` | error / on-error |
| `error-soft` / `on-error-soft` | error-container / on-error-container |
| `scrim` / `shadow-color` | scrim / shadow |

Note: Stepbro's dark palettes often set `primary` to white (neogreen dark: `#ffffff`) and put the colour in `primary-container` (`#00f46b`). That is why the default `.mk-button` uses `accent-soft`.

## Themes

| Id | Name | Shown by Stepbro | Seed (dark surface-tint) |
|---|---|---|---|
| blue | Blue | yes | #b3c5ff |
| purple | Purple | yes | #d2bcff |
| neogreen | Neogreen (default; Money's default) | yes | #00e563 |
| red | Red | yes | #ffb4ac |
| pink | Pink | yes | #f7acff |
| pastel-pink | Pastel Pink | yes | #ffcee8 |
| brown | Brown | yes | #ffb783 |
| super-blue | Super Blue | yes | #bcc2ff |
| gray | Gray | yes | #c6c6c6 |
| oled | Oled (Tasks' default; dark only, light uses Black) | yes | #9fb8e4 |
| black, green, orange, cold-blue, modern-1, funny, new, new2, black-green | — | hidden | see `THEMES` |

Selectors: light `[data-mk-theme="id"]`; dark `[data-mk-theme="id"][data-mk-mode="dark"]` or inside `[data-mk-mode="dark"]`; system dark through `prefers-color-scheme` unless `data-mk-mode="light"`. Default palette (neogreen) sits in `:where(:root)` with zero specificity.

Generator: `generateTheme(seed, { variant, contrast })` (Material Color Utilities 0.3; variants tonal-spot, vibrant, expressive, neutral, content, fidelity, monochrome) → same 37 roles; `themeCss(id, palettes)` → same selectors; `applyTheme(seed, { id })` injects and selects it.

## Type

| Role | Large | Medium | Small |
|---|---|---|---|
| display | 57/64, 400, −0.25 | 45/52, 400 | 36/44, 400 |
| headline | 32/40, 400 | 28/36, 400 | 24/32, 400 |
| title | 22/28, 400 | 16/24, 500, .15 | 14/20, 500, .1 |
| body | 16/24, 400, .5 | 14/20, 400, .25 | 12/16, 400, .4 |
| label | 14/20, 500, .1 | 12/16, 500, .5 | 11/16, 500, .5 |

Tokens `--md-sys-typescale-<role>-<size>-{font,size,line-height,weight,tracking}`; classes `.mk-type-<role>-<size>`. Stepbro's bundle writes weights as `400px`; here they are plain numbers (adaptation). Fonts: DM Sans (`--mk-font`), Geist Mono (`--mk-font-mono`), Material Symbols Rounded (`.mk-icon`).

## Shape, space, motion

- Radii: xs 8, sm 12, md 16, lg 24, xl 32 (bubble), 2xl 40 (dialog, observed 400 × 40 on desktop), 3xl 48 (chat window), 4xl 64 (mobile dock), full 999. Mobile dialogs go full screen with radius 0 under 680 px.
- Space: `--mk-space-n` = n × 4 px (1…16).
- CSS curves: `--mk-ease-signature`, `--mk-ease-tint` (same), `--mk-ease-flow` (`cubic-bezier(.25,.1,.25,1)`), `--mk-ease-close`, `--mk-ease-blur-away`, `--mk-ease-nav-radius` (`.38,.49,0,2`), `--mk-ease-nav-move` (`.38,.49,0,1.2`), `--mk-ease-swatch` (`.38,.49,0,1.5`), `--mk-ease-swatch-light` (`.11,1,0,1`), `--mk-ease-slot`. Durations `--mk-dur-fast .25s`, `--mk-dur .45s`, `--mk-dur-slow .7s`.

## Controls (Stepbro's Material Web overrides)

| Control | Values |
|---|---|
| Button | 40 px, 24 px sides, capsule; filled = primary-container; small 32 px, 16 px sides, radius 12; state layer 8 % hover, 10 % focus/press |
| Field | filled, surface-container-high, radius 16, no active indicator, 56 px; error → error-container |
| Filter chip | capsule, no outline, container-high; selected primary-container / on-primary-container |
| Checkbox | radius 6 |
| Menu | radius 16 |
| Switch | 52 × 32 track, thumb 16 → 24 px |

## Glass (Dousan Miao, v0.5)

`.mk-glass` on any button, link or chip; one element, no JS (`css/controls/glass.css`). Dousan's layers:

| Layer | Value |
|---|---|
| Surface | `linear-gradient(-75deg, a, b, a)`: a 5 % / b 22 % white (dark: 2 % / 8 %); `backdrop-filter: blur(4px)`; inner/outer shadows (`--mk-glass-shadow`, `-hover`, `-active`); radius 999vw |
| Ring (`::before`) | `conic-gradient(from var(--mk-glass-angle-1), …)` + vertical gradient, masked to a `clamp(1px, .0625em, 4px)` border (`mask-composite: exclude`); angle −75° → −125° on hover, 0.5 s (`@property`) |
| Shine (`::after`) | band `transparent → 55 % white 40–50 % → transparent` at `--mk-glass-angle-2` (−45°), `200% 200%`, `mix-blend-mode: screen`; position 0 % → 25 % hover → `50% 15%` and −15° pressed, 0.5 s `cubic-bezier(.25,1,.5,1)` |
| Shadow (`.mk-glass__shadow`, optional) | blurred gradient ring 22 % → 10 % black (dark 85 % → 55 %) under the button; only its lower part shows |
| Press | `scale(.95)` on Dousan's 400/10 spring (`--mk-ease-press`, `--mk-dur-press`) |

Light/dark through `light-dark()` (themes set `color-scheme`). Without `backdrop-filter`: an almost opaque background. It is layered CSS, not refraction — like the original.

Related tokens: `--mk-ease-glass`, `--mk-ease-sheet`, `--mk-ease-siena`, `--mk-ease-quint`, `--mk-ease-press` / `--mk-dur-press` (400/10), `--mk-ease-success` / `--mk-dur-success` (260/18). `motionSpring(k, c)` and `springLinear(k, c)` turn any Motion spring into a GSAP ease or a CSS `linear()`.

