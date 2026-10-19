# frame-zoom

Un marco que se cierra como una ventana mientras cruza la pantalla: entra completo por abajo, a media pantalla va al 90 % y al irse por arriba llega al 80 %, con la imagen de dentro creciendo al revés (110 % → 130 %; en el móvil 95–100 % y 105–110 %). Sigue al scroll de la página sin retraso. `open(true)` lo devuelve completo (1 s `expo.out`).

## HTML / Astro

```html
<div data-mk="frame-zoom" class="frame" style="border-radius: 24px">
  <video src="trailer.mp4" muted autoplay loop playsinline></video>
</div>
```

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
const zoom = useFrameZoom(ref);
<button onClick={() => zoom.current?.open(true)}>Ver</button>
```

## API

`createFrameZoom(root, { start, end, lerp, scroll })` → `{ seek(p), open(on), state, destroy }`.

## Accesibilidad

Con movimiento reducido el marco queda completo y quieto. No es una entrada (no esconde nada), así que la red de seguridad de `MK_HEAD_SCRIPT` no lo apaga.
