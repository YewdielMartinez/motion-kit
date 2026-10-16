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
