# chat-background

El fondo vivo del chat de Stepbro: dos manchas suaves (primary-container y tertiary-container, degradados radiales de 800 px, saturación 150 %) que orbitan detrás del chat, con grano encima. La energía (0…1, por ejemplo la del micrófono) acelera las órbitas (`10 − 3.5·e` s y `15 − 4.5·e` s), sube su opacidad (`.5 + .15·e`) y las agranda (`(1 + .1·e)·scale`).

El estado "ocupado" del onboarding la lleva a energía 1.6 y escala 1.8 en 0.8 s (`power2.out`) y la devuelve en 0.6 s (`power2.inOut`).

Origen: Stepbro PrettyBackground (`chat-background`, `background-audio-energy`, `onboarding-busy-background` en el kit). El grano es un SVG `feTurbulence` en lugar del PNG de Stepbro.

## HTML / Astro

```html
<div class="panel" style="position: relative">
  <mk-chat-background energy="0"></mk-chat-background>
  …
</div>
```

`element.setEnergy(0.4)`, `element.busy(true)`. Sin custom element: `createChatBackground(div)`.

## React

```tsx
<div style={{ position: 'relative' }}>
  <ChatBackground energy={energy} />
</div>
```

## Micrófono

```js
import { audioEnergy, createChatBackground } from '@yewdiel21/motion-kit';
const background = createChatBackground(el);
const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); // tu app pide el permiso
const meter = audioEnergy(stream, (energy) => background.setEnergy(energy));
// al terminar: meter.stop()
```

`audioEnergy` usa FFT 256, suavizado .3, −90…−10 dB, el 40 % grave de las bandas ×3 (máx. 1), ataque .8 y caída .15. Nunca pide el micrófono por su cuenta.

## API

`createChatBackground(root, { energy, scale })` → `{ setEnergy, setScale, busy(on), energy, scale, destroy }`; `chatBackgroundOf(el)` devuelve la instancia que corre en un elemento.

## Variables CSS

`--mk-chat-blob-1`, `--mk-chat-blob-2` (colores), `--mk-chat-background-opacity`; las escribe el motor: `--mk-chat-orbit-1`, `--mk-chat-orbit-2`, `--mk-chat-blob-opacity`, `--mk-chat-scale`.

## Accesibilidad

Decorativo (`aria-hidden`). Con movimiento reducido las manchas no orbitan.
