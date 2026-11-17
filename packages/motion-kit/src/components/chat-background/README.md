# chat-background

El fondo vivo del chat. Por defecto, dos manchas suaves (primary-container y tertiary-container, degradados radiales de 800 px, saturación 150 %) que orbitan detrás del chat, con grano encima. La energía (0…1, por ejemplo la del micrófono) acelera las órbitas (`10 − 3.5·e` s y `15 − 4.5·e` s), sube su opacidad (`.5 + .15·e`) y las agranda (`(1 + .1·e)·scale`).

El estado "ocupado" del onboarding la lleva a energía 1.6 y escala 1.8 en 0.8 s (`power2.out`) y la devuelve en 0.6 s (`power2.inOut`).

Con los valores por defecto el resultado es idéntico al de siempre (mismos píxeles en la misma fase de la órbita). Todo lo demás es configuración.

## HTML / Astro

```html
<div class="panel" style="position: relative">
  <mk-chat-background energy="0"></mk-chat-background>
  …
</div>

<mk-chat-background variant="aurora" preset="night" colors="#6750a4, rgb(255 180 169)" blobs="4" speed="0.6" interactive></mk-chat-background>
```

`element.setEnergy(0.4)`, `element.busy(true)`, `element.set({ variant: 'mesh' })`. Cada atributo cambia en vivo, en el sitio: no se reconstruye nada. Sin custom element: `createChatBackground(div, options)`.

## React

```tsx
<div style={{ position: 'relative' }}>
  <ChatBackground energy={energy} variant="aurora" colors={['#6750a4', '#ffb4a9']} speed={0.6} />
</div>
```

Un array `colors` nuevo con los mismos colores no hace nada: se compara por contenido y los cambios se aplican en el sitio, sin recrear el motor.

## Opciones

| Opción (atributo) | Por defecto | Qué hace |
| --- | --- | --- |
| `variant` | `'blobs'` | `'blobs'` manchas orbitando · `'aurora'` bandas lentas · `'mesh'` malla de degradados que flota · `'dots'` puntos · `'grid'` cuadrícula · `'plain'` superficie tonal. |
| `preset` | – | `'calm'`, `'vivid'`, `'night'`, `'paper'`, `'studio'`: fijan varias opciones a la vez con colores del tema. Lo que des tú manda sobre el preset. |
| `colors` | los del tema | De uno a cuatro colores CSS (array, JSON o separados por comas; `var(--…)` vale). Con menos de cuatro se repiten por orden. |
| `blobs` | según variante (2, 3, 4, 2, 2, 1) | Número de capas, 2 a 5. |
| `size` | `800` | Diámetro de una mancha en px; las otras variantes crecen con él. |
| `blur` | `1` | Suavidad del borde, de 0 (nítido) a 1 (como siempre). No hay filtro de desenfoque: es la caída del degradado. |
| `intensity` | `1` | Multiplica la opacidad de las capas, 0 a 2. |
| `speed` | `1` | Velocidad del movimiento, 0 a 4, independiente de la energía (0 lo detiene). |
| `grain` | `true` | Grano encima. |
| `grain-strength` (`grainStrength`) | `0.3` | Opacidad del grano, 0 a 1. |
| `background` | ninguno | Color bajo las capas (cualquier color CSS). |
| `interactive` | `false` | La composición se inclina con suavidad hacia el puntero del contenedor. |
| `paused` | `false` | Detiene el movimiento; la composición se queda. |
| `energy`, `scale` | `0`, `1` | Como siempre. |

`set(options)` (en la instancia y en el elemento) cambia cualquiera en vivo, con transición suave; `undefined` devuelve la opción a su preset o valor por defecto. `instance.options` devuelve las opciones en efecto (valores por defecto, preset y explícitas ya mezclados).

Cada variante responde a la energía a su manera: las manchas y los brillos orbitan más rápido y brillan más; las bandas de la aurora se ensanchan y derivan antes; la malla flota con más ritmo; los puntos y la cuadrícula suben su opacidad y sus brillos; la superficie plana enciende un resplandor central.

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

`createChatBackground(root, options)` → `{ setEnergy, setScale, set, busy(on), energy, scale, options, destroy }`; `chatBackgroundOf(el)` devuelve la instancia que corre en un elemento.

## Personalización

Las variables se leen en el punto de uso: valen en el propio fondo, en cualquier ancestro o en `:root`.

| Variable | Por defecto | Qué cambia |
| --- | --- | --- |
| `--mk-chat-blob-1` … `--mk-chat-blob-4` | primary-container, tertiary-container, y 3 y 4 repiten 1 y 2 (en `aurora`: primary, tertiary, secondary) | Los colores de las capas. |
| `--mk-chat-background-color` | `transparent` | Color bajo las capas. |
| `--mk-chat-background-opacity` | `1` | Opacidad de todo el fondo. |
| `--mk-chat-blob-diameter` | `800px` | Diámetro de una capa. |
| `--mk-chat-saturate` | `150%` | Saturación de las capas. |
| `--mk-chat-grain` | `0.3` | Opacidad del grano. |
| `--mk-chat-fade` | `1s` | Transición de la opacidad de las capas (energía, intensidad). |
| `--mk-chat-change` | `0.7s` | Transición de colores, suavidad, grano y color de fondo al cambiar una opción. |
| `--mk-chat-lean` | `28px` | Cuánto se inclina hacia el puntero con `interactive`. |
| `--mk-chat-pattern-gap` | `22px` | Separación de los puntos y la cuadrícula. |
| `--mk-chat-pattern-size` | `1.1px` | Radio de cada punto. |
| `--mk-chat-pattern-color` | el texto al 34 % (puntos) o 13 % (cuadrícula) | Color del patrón. |
| `--mk-chat-surface` | `--mk-surface-2` | Relleno de la variante `plain`. |

Las escribe el motor: `--mk-chat-orbit-1`, `--mk-chat-orbit-2` (duración de la órbita de las dos primeras manchas con la energía), `--mk-chat-blob-opacity`, `--mk-chat-scale`, `--mk-chat-hold` (suavidad), `--mk-chat-energy`, `--mk-chat-intensity`, `--mk-chat-lx` y `--mk-chat-ly` (inclinación, −1…1).

## Rendimiento

Solo se mueven `transform`, `opacity` y `translate/scale` de capas que se pintan una vez. Las órbitas son Web Animations (en el compositor) y la velocidad es su `playbackRate`, así que cambiar la velocidad o la energía no las reinicia. No hay `blur()` ni se anima ningún filtro. El cambio de color o de suavidad usa una transición CSS de una propiedad registrada: solo repinta mientras dura, nunca en reposo. Se pausa fuera de pantalla, con la pestaña oculta y con `paused`.

## Accesibilidad

Decorativo (`aria-hidden`). Con movimiento reducido no se crea ninguna animación y se ve una composición quieta; todas las opciones siguen funcionando.
