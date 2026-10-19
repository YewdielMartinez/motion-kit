# Recipe parameters and origin

Values were read from the public bundles of spencergabor.com (Nuxt 3, analysed with REA on 2026-10-14) and Stepbro Tasks/Money, then re-implemented. No third-party code is shipped.

## Shared

| Name | Value | Origin |
|---|---|---|
| Spring | `v = v·friction^dt + (target − x)·stiffness·dt; x += v·dt`, stiffness .05, friction .8 | spencergabor.com `useSpring` |
| Frame loop | one `gsap.ticker` callback, `dt = Δms / (1000/60)`, capped at 3; recipes subscribe only while visible | spencergabor.com shared rAF loop |
| `--mk-ease-elastic` | `linear(0, .5737 7.6%, … 1.0011 81.26%, 1)` | spencergabor.com `--ease-out-elastic` |
| `--mk-ease-elastic-hover` | `linear(0, .2178 2.1%, … .9981 86.66%, 1)` | spencergabor.com `--ease-out-elastic-100-30` |
| `ELASTIC` (GSAP) | `elastic.out(1, 0.45)` | visual match of `--mk-ease-elastic` |
| `mk-signature` | `M0,0 C0.308,0.19 0.107,0.633 0.288,0.866 0.382,0.987 0.656,1 1,1` | Stepbro signature curve |
| `mk-flow` | `M0,0 C0.25,0.1 0.25,1 1,1` | Stepbro flowSoft |
| `mk-close` | `.56,.27,0,1` | Stepbro close fade |
| `--mk-shadow` | `0 9px 21px rgb(0 0 0/.1), 0 38px 38px rgb(0 0 0/.09), 0 85px 51px rgb(0 0 0/.05)` | spencergabor.com `--shadow` |

## spring-cards

- Start offset: random ±100 px, released after 100 ms.
- Pointer push: `dx = (px − cx)/innerWidth·2`, `dy = (py − cy)/innerHeight·2`, `k = max(0, 1 − hypot(dx, dy))^6 · .4`, `push += movement·k`, `push *= .9^dt`.
- CSS: `rotate: calc(tilt − velocity·.25deg)`; tilts 2°, −3°, 6°, −2°; vertical offsets 5 %, −6 %, 5 %, −4 %.
- Entrance: `scale 0 → 1`, 1 s, elastic, `i·.08s + .4s`.
- Portfolio change: 4:3 cards and −1.5 % overlap (Spencer: square, −6 %) so text on covers stays readable.

## curved-carousel

- Friction .85; drag velocity = pointer movement per frame; on release `v·2`, rest `x − v·f/(1−f)`, snap to the nearest slide, approach `x += (target − x)(1 − f^dt)`.
- Tap: under 6 px of travel (Spencer: < 10 px and < 100 ms).
- Wheel: `v −= deltaX·.2` when horizontal; snap 150 ms after the last wheel event.
- Arc: `rotate: t·.03deg`, origin `50% 70vw`, `translateY: cos(t·π/1000)·−3rem + 3rem`, title opacity `cos(t·π/600)`; `t` = slide centre − viewport centre in px.
- Entrance: media from `scale .8; translate 0 20%`, 1.4 s elastic, delay `sin(k·π/2)·.12s`.

## pile

- Layers: `rotation = rand(2,5)·(±1 alternating)`, `offsetX = rand(4,10)·random sign`, `offsetY = (n − i)·5`; seeded (mulberry32) so SSR and client match.
- CSS: `rotate: rot·.6deg`, `translate: px·.3% py·.3%` (Spencer: .5deg / .25%).
- In view: media `scale .7 → 1`, shadow `0 → 1`, .8 s elastic; hover 1.01/1.02/1.03, active .97/.98/.99.

## words

- `scaleY 0 → 1`, `yPercent 25 → 0`, origin bottom, .8 s, `ELASTIC`, 100 ms between words, 60 ms between letters.
- Spencer did this with CSS transitions and `@starting-style`; the package uses GSAP SplitText so reduced motion and text replacement work.

## flow (Stepbro)

- From `y −20`, `blur(16px)`, opacity 0 → 0, 0.5 s, 50 ms stagger, `mk-flow`.

## pop

- `scale .7 → 1` + opacity, 1.1 s, `ELASTIC`.

## fit-text

- Measures at 100 px, sets `font-size = 100 · available · .995 / width`; refits on parent width changes only.

## stretch-footer

- Phantom of 100dvh at the end of the flow; `g = lerp(g, scrollY, 1 − e^(−.9·dt))`.
- `scaleY = map(g, phantomTop − vh, phantomTop, 0, 1)`; `offsetY = map(…, vh − titleBottom, 0)`, both clamped.

## radial-menu

- Item position: `translate(sin(i·.9 + 1.5708)·−r, cos(i·.9 + 1.5708)·r)`, r = 3.6rem (Spencer: spacing .75, start 1.25).
- Open: `scale .5 → 1`, .5 s elastic, `i·.05s`; close: .15 s `cubic-bezier(.55,.055,.675,.19)`.

## pill

- Hover `scale 1.05` + shadow, active `.95`, .8 s elastic; `.mk-stretch` hover `scaleY(1.2)`, 1 s elastic-hover.

## Stepbro v0.2 (Tasks `especificacion-replicacion.json`, Money `replication-catalog.json`)

| Name | Value | Kit id |
|---|---|---|
| `mk-fade-away` / `mk-blur-away` | `.56,.27,0,1` / `.37,.35,0,1` | modal-close-origin |
| `mk-chat-scroll` | `M0,0 C0.308,0.19 0.318,0.567 0.5,0.8 0.593,0.921 0.656,1 1,1` | chat-scroll |
| `mk-layout-reflow` / `mk-sortable-land` | spring path `FA(.52)` / `FA(.62)` (stiffness 5.6, sampled 72 steps) | task-layout, task-drag |
| `--mk-ease-signature` | Stepbro's own `linear()` sampling of the signature (its backdrop tint) | tasks-modal-backdrop |

### flowIn / flowOut / stepChange

- In: `y −20 → 0` (style 2: `scale .9 → 1`), blur 16 → 0, opacity, 0.5 s, 50 ms, `mk-flow`; `reverse`, `target` selector. Out: `y 0 → 20`, blur 0 → 16, opacity 1 → 0.
- Step change: await out → mutate → next frame → in; 0.5 s (0.45 in verification dialogs).
- Named: menu `style 2`, .9, blur 4, .35 s, 40 ms, delay .1, reverse · palette .5, blur 4, .1 s, 10 ms · form `[data-flow-item]` .9, blur 8, .35 s, 40 ms · landing .85, blur 24, .4 s, 50 ms, delay .15 · content `[data-flow], .markdown-content > *` style 2, .6 s, 60 ms.

### tabs

- Indicator to the selected tab's box (Flip.fit in the original), 0.45 s, signature; centres a scrolling list; reduced: instant.

### counter

- `numberSoft` (= `mk-flow`), 0.6 s (prices 0.7 s), from the value shown. Onboarding reveal: rAF, 0.9 s, `1 − (1 − p)^3`.

### details

- Height `0 ↔ scrollHeight` + content opacity, 0.32 s, signature; chevron 0 ↔ 180°, 0.25 s; `clearProps` after opening so nested content can grow.

### reveal

- Radial gradient veil from the origin's centre (else last pointer, else the centre), progress 0 → 100 % with `power2.out`, then the veil fades with `power1.out`; overshoot 2. Speeds (travel/fade): fast .5/.25, normal .7/.35, slow 1.05/.5, slower 1.6/.75 s.

### reflow

- `Flip.from` on `data-flip-id`, 0.62 s `mk-layout-reflow`, `zIndex 3`; new items `scale .94 → 1` + opacity in 0.372 s.

### slot-text

- Per changed letter: out and in by one line height, 300 ms `cubic-bezier(.34,1.56,.64,1)`, 45 ms cascade, 50 ms exit offset, letter fade 280 ms, deterministic tilt ≤ 5° (noise `sin((i+1)·12.9898 + c·78.233)·43758.5453`), width eases `cubic-bezier(.2,0,0,1)` (≥ 140 ms); trailing letters collapse at 55 % of their time.

### chat (motion functions)

- Bubble `scale .5 → 1`, blur 24 → 0, autoAlpha, 0.7 s signature, 60 ms; origin right (user) / left (assistant). Words `y 16 → 0`, blur 6 → 0, 0.25 s, 50 ms, `back.out(1)`; skip `table`/`pre`; whole block if splitting grows the text by > ½ line.
- Composer: height → scrollHeight (min 64), 0.18 s `power2.out`. Scroll to bottom: 0.35 s `mk-chat-scroll`.

### sortable

- Stepbro Tasks `useDragReorder` ("transform" mode). Threshold 6 px; floating copy (cloned into the item's own list, `position: fixed`, so the list's CSS still styles it) follows a spring 1100/38 with mass `clamp(√(w·h / 24000), 1, 2.5)`; tilt spring 170/13 toward `14·tanh(torque / 14)`, torque from smoothed velocity (×2e-3) and acceleration (×45e-5) about the grab point (arm Y ≥ .4). Lift 0.18 s `power2.out`, scale `1 + .03·lift`, shadow `0 12·lift 32·lift rgb(0 0 0 / .22·lift)`.
- Neighbours: `y` by the item's height + the space to its neighbour, 0.62 s `mk-layout-reflow` (FA .52); insertion index by the pointer against item midpoints; group by pointer x (then y). Land 0.42 s `mk-sortable-land` (FA .62) to the slot, cross-fade 0.277 s `power1.inOut` to a copy styled by the destination list.
- Auto-scroll: scrollable ancestors (and the page) within 56 px of an edge, `ceil(16 · min(1, d / 56))` px a frame. Touch (`pointer: coarse`): handle only. Escape / pointercancel: back. Keyboard (added): Space/Enter, arrows, Escape; reflow 0.62 s; `aria-live` announcements.

## iyo.ai (v0.7, REA research `REA - iyo.ai`)

### island (navbar `nav`/`d3`)

- Shell fixed top 2rem, 23.5rem wide (28rem ≥ 1920 px; 1rem / 5vw side margins ≤ 767 / 479 px), radius 3em → 2em (0.4 s `cubic-bezier(.4,0,.2,1)`, closing 0.45 s late). Glass `blur(20px)` on `#38383899` + `linear-gradient(141deg, #a9c2f214, #62718c24)`.
- Content `grid-template-rows 0fr → 1fr`, 0.6 s `cubic-bezier(.625,.05,0,1)`, 0.125 s late. Backdrop black 0 → .4, 0.7 s `cubic-bezier(.5,.5,0,1)`, 0.1 s late. Rows `opacity 0 → 1`, `translateY 3em → 0`, 0.6 s, delay `0.15 + i·0.025` s.
- Entrance `yPercent −300 → 0`, 1.8 s (no ease given, so GSAP's `power1.out`). Card hover: siblings 20 % (0.15 s ease-out), picture 1.04 (0.4 s, back 0.3 s `cubic-bezier(.25,.46,.45,.94)`). Closes on a scroll > 1 px after wheel / touchmove.

### card-dock (`product-cards`, `PM`)

- Stack, from the end: `translateY(90 % / 180 % / 270 % / 360 %) scale(.93 / .87 / .8 / .73)`; open 0.8 s, close 0.64 s, `cubic-bezier(.48,.01,0,1.08)`. Card 4rem → 4.5rem, 0.6 s `cubic-bezier(.77,0,.175,1)`; surface `#38383899 → #555555b0` 0.3 s `cubic-bezier(.65,0,.35,1)`; `blur(19px)`, border `#8a8a8a1a`, radius .9rem.
- Title opacity 0.5 s, `translateX(−15 % → −120 %)` 0.4 s. Intro: spread 1600 ms from the call, then the CTA fades in. Tablet (768–1024 px, `hover: none`): the first tap opens.

### snap-strip (`product-card-mobile`, `CM`)

- 5000 ms a card, 2000 ms wait after mousedown / touchstart / wheel, `data-delay 500`, cards 68vw. iyo uses Smooothy (snap physics, cloned loop); here native scroll-snap.

### fill-text (`GM`)

- SplitText `words, chars`; `fromTo(chars, { autoAlpha: .2 }, { autoAlpha: 1, stagger: .1, ease: 'linear' })` (0.5 s each), scrubbed `top 90%` → `center 40%`.

### particle-hero (`wK` / `YW` / `dE`, adapted)

- iyo: 1280² points, RGBA float ping-pong, Newton step .4 × 4 toward the field's zeros, Chladni `sin(mπx/a)·sin(nπy/b)`, destination by hash vs `texturePercent`, damping `.985^dt60`, pointer radius .16 / force .0225 × smoothed speed (`min(d·5, 1)`, `.8 old + .2 new`), fade in 1 s after .3 s `power2.out`. Timeline: modes m, n ∈ {3, 5, 7} every 6–12 s; frequency 20–45 every 5–10 s; Chladni 0–5 over 1.2–3 s `power2.inOut`; word cycle N = 3–6 s (out .4N, in .6N to .4–.8, hold 2–4 s).
- Kit: own shaders, size² points (128² by default), damping .91, pointer radius .28, words drawn locally (dark pixels < 120 of a 640 × 320 canvas), Canvas2D fallback (~1800 points).

## Collections and menu (v0.8)

All six have a `createX(root, options)` factory in the main entry, `useX(ref, options, deps)` in `/react`, CLI entry and vanilla/React playground page. `autoInit()` supports all six. Destroy restores the host and clears timers, tweens, listeners, observers and generated markup.

| Name | Markup | Options and controls | Source |
|---|---|---|---|
| ticket-menu | `.mk-dialog.mk-menu` dialog with `[data-mk-item]` | `MenuOptions`; `open`, `close`, `toggle`, `items`, `isOpen`; also `<Menu.Root ticket>` / `<mk-menu ticket>` | Siena: .9 s opening, 1.1 s rows from 150%, stagger .02; clip-path adapts the site's grid panels |
| infinite-reel | `.mk-infinite-reel > [data-mk-reel-track]` | `axis x/y`, `speed 0`, `friction .95`; `moveBy`, `position`, `pause`, `resume` | Siena: DOM/inertia adaptation, without original scene or snap |
| repel-bento | `.mk-repel-bento` with cards | `distance 30`, `breakpoint 1024`; `play`, `reset` | Dousan: entry spring 60/15, stagger .006, .6 vector; neighbours min(5000/d,30), spring 300/25 |
| rotator | `.mk-rotator` with one item per child | `interval 8000`, `autoplay true`, `index`, `onChange`; `select`, `next`, `previous`, `index` | Dousan testimonials: .25 s, y 5→0 |
| drag-ruler | `.mk-drag-ruler[aria-label]` | `min 0`, `max 8`, `step .1`, `value max`, `pixelsPerUnit 60`, `onChange`; `set`, `value`; `mk:change` | Dousan's years ruler |
| dock-pill | `.mk-dock-pill` with `[data-mk-dock-item]` links/buttons | `index`, `onSelect`; `select`, `index`; `mk:select` | Dousan's activeTabPill, spring 380/30 |

Reduced motion disables inertia, autoplay, entry and repulsion, keeping manual navigation. Reel copies are inert, aria-hidden and have no duplicate IDs. Ruler supports arrows, Home/End and PageUp/PageDown. Dock supports arrows/Home/End and skips disabled items. Keep rotator controls outside its child list.

## Image shaders (v0.9, explicit `/gl`)

`createLiquidBlend`, `createMatcap`, `createShaderGrain`, `createShaderBlur` share `{ images?, progress?, amount?, maxDpr? }` and return `{ setProgress, setAmount, pause, resume, mode, destroy }`. Images default to the host's first two `<img>` elements; one image is repeated. Same-origin or CORS-enabled images; loading is observed. A host with explicit dimensions is required. React hooks have the corresponding `use…` names. These factories are not exported from the main entry or registered with autoInit.

- Liquid: `amount .15`, progress 0→1 blends the two textures with centre-weighted UV waves. OFFFICE `liquid-swap` mechanism adapted to images without models or render targets.
- Matcap: analytic sphere, normal UV .495+.5, hemispheric light and gain .15; optional image used as matcap. OFFFICE's model renderer is not included.
- Grain: own temporal hash, amount .07 from Siena's postprocess; 24 Hz grain, fixed frame for reduced motion.
- Blur: amount 5 image pixels, seven weighted samples with Siena's .19648255/.29690696/.09447040/.01038136 weights and 1.41176471/3.29411765/5.17647059 offsets. Progress rotates the direction x→y.

WebGL unsupported, compilation/texture error or context loss leaves the original HTML available. Context restoration rebuilds resources. The canvas is decorative; loops pause offscreen and in hidden tabs. No Three/OGL dependency and no shaders/assets copied from the researched sites.
