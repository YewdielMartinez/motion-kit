# particle-hero

Una nube de puntos simulada en la GPU que se posa sobre las líneas de un patrón de interferencia que cambia solo (modos de Chladni de [3, 5, 7] cada 6–12 s, frecuencia 20–45 cada 5–10 s, distorsión 0–5 en 1.2–3 s) mientras una parte de los puntos (40–80 %) se va a dibujar una palabra y luego vuelve. El puntero los empuja según su velocidad. Aparece en 1 s tras 0.3 s.

Simula `size²` puntos (16 384 por defecto, hasta 65 536) y dibuja las palabras en local. Sin WebGL2 con texturas float utiliza unos 1800 puntos en Canvas2D; sin canvas mantiene el HTML visible.

Vive en la entrada opcional `@yewdiel21/motion-kit/gl`, así las páginas sin él no cargan sus shaders.

## HTML / Astro

```html
<section id="hero" style="height: 80vh; background: #15130f">
  <h1>Objetos que escuchan</h1>
</section>
<script>
  import { createParticleHero } from '@yewdiel21/motion-kit/gl';
  const hero = createParticleHero(document.getElementById('hero'), { words: ['ESCUCHA', 'CREA'] });
  // hero.setWord('HOLA'); hero.setTextureMix(0.7); hero.setPattern(1); hero.destroy();
</script>
```

El anfitrión fija la altura y el fondo; el canvas se coloca debajo de su contenido (`.mk-particle-hero`).

## React

```tsx
const ref = useRef<HTMLElement>(null);
const hero = useParticleHero(ref, { words: ['ESCUCHA', 'CREA'], size: 128 });
```

## API

`createParticleHero(root, { words, size, pointSize, color, seed, forceFallback, onMode })` → `{ mode, setWord(text), setTextureMix(0…1 | null), setPattern(0|1|2), pause(), resume(), destroy }`. `mode`: `webgl2`, `canvas2d` o `none`; también en `data-mk-mode` de la raíz (`context-lost` si la GPU pierde el contexto: desmonta y vuelve a montar). Una segunda llamada con la misma raíz devuelve la misma instancia.

## Rendimiento

El estado ocupa `size² × 16` bytes por textura (256 KB con 128). DPR limitado a 1.5. Corre en el ticker compartido solo mientras el hero está cerca de la pantalla y la pestaña visible. Mide en las GPU de tu público antes de subir `size`.

## Accesibilidad

El canvas es decorativo (`aria-hidden`): el texto y el nombre del hero van en HTML. Con movimiento reducido dibuja una composición quieta (la palabra formada) sin bucle.
