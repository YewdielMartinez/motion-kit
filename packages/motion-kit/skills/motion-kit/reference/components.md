# Components

A component brings its own markup and styles; recipes animate yours. Each one lives in `src/components/<name>/`:

| File | Job |
|---|---|
| `engine.ts` | `create<Name>(root, options) → { …controls, destroy }`. Vanilla. Works on existing markup; creates only temporary internals (ghosts, generated children) and removes them. Defaults from `core/timing.ts`; reduced motion gives the end state; `destroy()` restores the DOM. |
| `<name>.css` | Styles on `--mk-*` tokens; parts as `[data-mk-part="…"]`; own variables `--mk-<name>-*`. |
| `element.ts` | `<mk-<name>>` custom element on `MkElement` (light DOM). `static options` maps attributes (kebab-case) to engine options: `string`, `number`, `boolean` (presence), `list` (comma separated), `json`. The engine is created on connect, recreated on attribute change, destroyed on disconnect. |
| `react.tsx` | `'use client'` component that renders the root and creates the engine in a layout effect; callbacks read through refs; `className`, `style`, `unstyled`. |
| `README.md` | Markup (HTML and React), options/attributes, events, CSS variables, accessibility, origin of every parameter. |

`registry.json` lists it (`kind: "component"`, `files`, `element`, `react`, `requires`, `since`). The CLI (`list`, `add --elements --react`), the CSS build (`dist/css/components/<name>.css`, included in `/css`), the playground and this skill read from there. `pnpm test` checks that every component has the five files.

## Add one

```sh
pnpm new component demo-card      # from the repo root
```

It writes the five files, `test/components/demo-card.test.ts`, `apps/playground/src/demos/demo-card/{Vanilla.astro,React.tsx}`, the registry entry (`since` = next minor) and the exports in `src/index.ts`, `src/react/index.ts` and `src/elements/index.ts`. Then:

1. Write the engine from the kit (`Stepbro - Kit de replicacion/…`): every duration in `TIMING`, curves in `EASE`.
2. Fill the README and the description in `registry.json`.
3. Extend the test (behaviour + destroy restores markup, with and without reduced motion).
4. `pnpm test`, `pnpm dev` and check the playground page in light and dark.

## theme-picker (v0.2)

- Engine `createThemePicker(root, { themes, showHidden, labels, onChange })` → `{ select(id), destroy }`. Generates `button.mk-swatch[data-mk-swatch]` for each theme unless the root already has swatches; `aria-pressed` follows `getTheme()`; clicking calls `setTheme`.
- `<mk-theme-picker show-hidden themes="a,b">`, `<ThemePicker />` (+ `<ThemeProvider>` / `useTheme()`).
- Motion: entrance `flowInPalette` (scale .5, blur 4, .1 s, 10 ms). Ball: circle → 32 px radius on hover (+ saturate 1.5) → 16 px when chosen, 0.5 s `--mk-ease-swatch`; inner ring; two blurred lights drift (3.5 s, background 4.5 s, `--mk-ease-swatch-light`).
- Variables: `--mk-swatch-size` 72px, `--mk-swatch-gap` 12px, `--mk-swatch` per ball.

## dialog (v0.3)

- Engine `createDialog(dialog, options)` on a native `<dialog>` → `{ open(origin?), close(), toggle(), float(), dock(), isOpen, isFloating, element, destroy }`. `open()` without argument grows from the focused control; `open(null)` scales in from .92.
- Options: `variant` morph | liquid, `placement` center | anchor | side, `backdrop`, `closeOnBackdrop`, `drag`, `float` (key), `autoResize`, `triggers` (`[data-mk-open="<id>"]`), `modal`, `labels`, `onOpen`, `onClose`.
- Parts: `[data-mk-part]` header, title (names the dialog), description, actions, body (scrolls), footer, close, handle (floating). `[data-mk-close]` anywhere inside closes.
- Motion (TIMING.dialog): open 0.7 s signature, colour 0.3 s, content blur 8 → 0; close 0.5 s through an inert ghost (content toward the opener on a 2 s path cut at 0.5 s, blur 32, radius 400, fade); fallback .92 / 0.35 s; backdrop 0.5 s signature linear(); auto-resize 0.45 s. Liquid (TIMING.liquid): springs 144/14 (kick 2400) open, 130/18 close. Drag: follow ×0.5, scale 1 − y/400, dismiss > 100 px, restore elastic.out(.5,.5) 0.5 s. Floating: spring 1100/38, glide decay 0.18 s, min 320 × 240, margin 8, `mk-float.<key>`.
- Element `<mk-dialog>` builds the parts from `heading` / `description` / `shared` / `float`; React `Dialog.*` compound components.

## menu (v0.3)

- `createMenu(dialog, { closeOnSelect, onSelect, … })`: a dialog anchored to its button, transparent backdrop, no drag or auto-resize, content not grown as a group; options `[data-mk-item]` cascade with `flowInMenu` (opacity only, so they can take focus). role menu / menuitem; arrows, Home, End; Enter/Space on non-button items. Event `mk:select` (value = `data-mk-value` or text).
- `<mk-menu id label keep-open>`; React `Menu.Root/Trigger/Content/Item/Separator`.

## toast (v0.3)

- Store (`components/toast/store.ts`): `toast(message, { origin, duration 4000, tone success|error|info|neutral, action, icon })`, `toast.dismiss(id)`, `toast.clear()`, at most 5 live; timers pause while the deck is open.
- `createToaster(host, { labels })` draws the cards (the one component that creates markup): stack peek 16 / −5 % / 3 drawn, hover expands (springEase .55, 60 ms) and collapses after 150 ms; origin morph by channels; letters 0.4 s / 20 ms after 0.225 s; exit 24 px + blur 4 in 0.3 s; swipe up 48 px or wheel 80 px dismisses. Host is a manual popover (top layer, above dialogs), role status / aria-live polite.
- `<mk-toaster>`, React `<Toaster />`; `toast` is exported from `.`, `/elements` and `/react` (one store).

## chat-background (v0.4)

- `createChatBackground(root, { energy 0, scale 1 })` → `{ setEnergy, setScale, busy(on), energy, scale, destroy }`; `chatBackgroundOf(el)` finds a running one. Writes `--mk-chat-orbit-1` (10 − 3.5·e s), `--mk-chat-orbit-2` (15 − 4.5·e s), `--mk-chat-blob-opacity` (.5 + .15·e), `--mk-chat-scale` ((1 + .1·e)·scale); adds the grain (`.mk-chat-background__noise`, SVG turbulence). `busy(true)`: energy 1.6 / scale 1.8 in 0.8 s power2.out; back 0.6 s power2.inOut.
- `audioEnergy(stream, onEnergy)` → `{ stop }`: FFT 256, smoothing .3, −90…−10 dB, lowest 40 % ×3, attack .8, release .15. The app asks for the microphone.
- `<mk-chat-background energy scale>` (attributes update in place), `<ChatBackground energy scale />`.

## chat (v0.4)

- `createChat(root, { animateExisting, clearOnSend, labels: { thinking }, onSend })` over `[data-mk-part="messages"]` (+ composer, input, send, mic) → `{ add(role, text), pending(), reply(el | text), confirm(bar), setRecording(on), scrollToLatest(), adopt(el), messages, destroy }`.
- A MutationObserver animates any new `[data-mk-message]` (`enterMessages` + `scrollToLatest`); history stays still unless `animateExisting`. `pending()` shows `[data-mk-pending]` after 500 ms; `reply` morphs it (Flip 0.7 s, `scale: false`, text width fixed, words rise) or enters normally. Enter / submit → cancelable `mk:send` → `onSend`. `capturePending` + `morphPendingToReply` for frameworks.
- `<mk-chat background mic placeholder thinking animate-existing>` builds its own list and composer when empty. React `Chat.Root/Messages(pending)/Message(role)/Composer/Confirm` + `useChat()`; `Chat.Messages` is a class component (getSnapshotBeforeUpdate measures the placeholder before React swaps it).
- Variables: `--mk-chat-radius` 40, `--mk-chat-bubble-radius` 32, `--mk-chat-user-bg/-fg`, `--mk-chat-assistant-bg/-fg`.

## nav (v0.4)

- `createNav(nav, { style, accent, reveal, storageKey, labels, onSelect })` → `{ select(i | value), setStyle(name), setAccent(on), index, style, items, destroy }`. Items: `.mk-nav__buttons .mk-nav__button` (value = `data-mk-value` or `href`); current = `aria-current="page"`; click → cancelable `mk:navigate` (`detail.originalEvent` for SPA routers). `revealShell(nav)` uncovers `.mk-shell` from the first button.
- CSS: Stepbro's seven `.app-nav.style-N` as `.mk-nav--{clasica|bonita|dock|guapa|tasks|melon|tunnel}`, `variant-1` → `.mk-nav--accent`, mobile-style-1 under 680 px, shell `.mk-shell` / `__view` / `__header` / `__title` / `__content`. Names hidden by a style stay readable (clip, not display none). Current icon fills (`mk-nav-icon` 125 ms, `--mk-icon-fill` registered with `@property`).
- `<mk-nav nav-style accent reveal storage-key>` (style and accent change in place), `<Nav items active onSelect navStyle accent reveal first actions />`.

## steps (v0.4)

- `createSteps(root, { index, duration .5, animateFirst, target '[data-mk-flow-item]', onChange })` → `{ next, prev, goTo, busy(on), index, count, steps, destroy }` (promises settle on the last requested step). Hidden steps get `hidden`; items flow out/in (opacity only on the way in so the title can take focus); `[data-mk-counter]` rolls (0.9 s); focus to `[data-mk-step-title]` or the first heading; `mk:step`; `busy` → `aria-busy` + the chat background inside.
- `<mk-steps index>` (index changes move), `<Steps index onChange busy>` + `Steps.Step` (direct children) + `Steps.Counter`.

## Gotcha: GSAP and hidden elements

`gsap.set(el, { clearProps: 'transform' })` measures the element first; an element with no width (a closed dialog, display: none) is moved to the end of the document and back to be measured, which shifts whitespace and disconnects custom elements inside. Engines clear their inline styles with `clearStyles(elements, properties)` instead when the element may be hidden.

Reading a transform (`gsap.getProperty(el, 'y')`, Flip) also writes `translate/rotate/scale: none` inline; engines that only measure clear those afterwards (see `sortable`'s `untouch`).

## Ticket menu (v0.8)

Use `<mk-menu ticket label="Sections">` or `<Menu.Root ticket>` for Siena's ticket presentation. The existing menu engine still handles roles, roving focus, disabled items, selection, Escape, focus return and the dialog lifecycle. Direct factory: `createTicketMenu(dialog, MenuOptions)`; declarative: `data-mk="ticket-menu"`. It uses a local clip-path opening (.9 s) and rows from 150% (1.1 s, .02 stagger), adapting Siena's grid-row panels. The underlying `createMenu` also accepts `ticket: true`.
