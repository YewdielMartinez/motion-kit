# fade-content

Contenedor cuyo contenido aparece con blur y fundido (y una subida opcional) al entrar en pantalla. Solo mueve `opacity`, `filter` y `transform`, así que no desplaza el layout.

Origen: `blurIn` de `src/motion/micro.ts` (Melonmind `search-result-item-in`, `power2.out`) convertido en entrada por scroll con `IntersectionObserver` y los ayudantes de `core/visible.ts`.

- **Qué entra:** los hijos marcados con `[data-mk-fade-item]`; si no hay ninguno, cada hijo directo con `eachChild`; si no, el contenedor entero.
- **Cuándo:** cada bloque se observa por separado y entra cuando se ve su `threshold`. Los que entran a la vez se escalonan `stagger` ms, en orden del documento.
- **Una vez o repetible:** con `once` (por defecto) entra una sola vez. Con `once={false}`, un bloque vuelve a su inicio cuando sale del todo y entra de nuevo al volver.
- **Al terminar:** cada bloque recupera su estilo original.

## HTML / Astro

```html
<mk-fade-content class="mk-fade-content" blur="12" rise="16" stagger="60">
  <h2 data-mk-fade-item>Título</h2>
  <p data-mk-fade-item>Texto</p>
</mk-fade-content>

<!-- Sin marcar hijos: cada hijo directo entra por separado -->
<mk-fade-content class="mk-fade-content" each-child blur="12">
  <article>…</article>
  <article>…</article>
</mk-fade-content>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-fade-content']);
</script>
```

Dentro de un `scroll-area`, observa contra su viewport:

```html
<mk-scroll-area class="mk-scroll-area" style="height: 20rem" axis="y">
  <mk-fade-content class="mk-fade-content" scroll-root="[data-mk-scroll-viewport]">
    <section data-mk-fade-item>…</section>
  </mk-fade-content>
</mk-scroll-area>
```

## React

```tsx
<FadeContent blur={12} rise={16} stagger={60}>
  <h2 data-mk-fade-item>Título</h2>
  <p data-mk-fade-item>Texto</p>
</FadeContent>
```

Con `as` eliges el elemento (`section`, `ul`…) e `instanceRef` da acceso a `play()` y `reset()`. Cambiar una opción vuelve a crear el motor y repite la entrada con los valores nuevos.

## Vanilla

```ts
const fade = createFadeContent(document.querySelector('.bloque'), { blur: 12, rise: 16 });
fade.play();
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `blur` | `blur` | `12` | Desenfoque inicial en px. `0` lo quita. |
| `duration` | `duration` | `700` | ms de la entrada de cada bloque. |
| `delay` | `delay` | `0` | ms antes del primer bloque. |
| `threshold` | `threshold` | `0.2` | Parte del bloque que debe verse (0–1). En un bloque más alto que la pantalla, esa parte de la pantalla. |
| `initialOpacity` | `initial-opacity` | `0` | Opacidad de partida (0–1). |
| `rise` | `rise` | `0` | px que sube al entrar. |
| `stagger` | `stagger` | `60` | ms entre los bloques que entran a la vez. |
| `eachChild` | `each-child` | `false` | Anima cada hijo directo si nada lleva `data-mk-fade-item`. |
| `once` | `once` | `true` | `false` (`once="false"`) repite al salir y volver a entrar. |
| `ease` | `ease` | `'power2.out'` | Curva GSAP. Las del kit son `mk-signature`, `mk-pop`, `mk-wipe`… |
| `trigger` | `trigger` | `'view'` | `view`: al verse. `load`: al crearse. `manual`: solo con `play()`. |
| `scrollRoot` | `scroll-root` | — | Contenedor con scroll: un elemento o un selector (primero el ancestro más cercano). Sin él, la ventana. |
| `rootMargin` | `root-margin` | `'0px'` | `rootMargin` del observador. |

## API

- `play()` muestra ahora todo lo que falte.
- `reset()` vuelve al estado inicial. Con `trigger: 'view'` observa de nuevo, así que lo que está a la vista entra otra vez y el resto espera. Con `load` o `manual`, llama después a `play()`.
- `shown` es `true` cuando todos los bloques han entrado.
- `destroy()` mata las animaciones, desconecta el observador y devuelve el estilo original.

Los bloques se leen al crear el motor; los que añadas después no se animan.

## Sin parpadeo inicial

Con `MK_HEAD_SCRIPT` en el `<head>`, el contenedor queda oculto hasta que arranca el motor. Sin ese script, el contenido puede verse un instante antes de ocultarse.

## Variables CSS

No tiene: los valores llegan por opciones o atributos. Aplica `.mk-fade-content` (o usa `<mk-fade-content>`) para el `display: block` y el estado oculto previo.

## Conflictos con transiciones propias

Con `rise`, el motor escribe `transform` en cada fotograma. Si un bloque tiene `transition: transform` en CSS (por ejemplo, `.mk-glow-card`), esa transición retrasa el movimiento. Marca con `data-mk-fade-item` un envoltorio del bloque, o usa `rise="0"`, que no toca `transform`.

## Accesibilidad

- **Contenido:** nunca desaparece del árbol accesible. Solo cambia su apariencia, sin `visibility` ni `display`.
- **Sin JavaScript:** el contenido se ve. Si los scripts fallan, `MK_HEAD_SCRIPT` lo muestra a los 2,5 s.
- **Movimiento reducido:** el contenido se ve desde el principio. `play()` y `reset()` no hacen nada.
