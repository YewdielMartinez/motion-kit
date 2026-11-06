# liquid-glass

Convierte cualquier elemento en una superficie de cristal que refracta lo que hay detrás. El fondo pasa por un filtro SVG (desplazamiento más brillo especular) aplicado con `backdrop-filter` en `::after`; `::before` lleva el tinte, el resplandor interior y el destello, y el contenido queda por encima. Con la opción `movable` se convierte en una lente que se arrastra sobre el contenido.

## Crédito de la técnica

La refracción (perfil de altura del borde, ley de Snell con el índice de refracción, mapas de desplazamiento y especular) está portada de [archisvaze/liquid-glass](https://github.com/archisvaze/liquid-glass), licencia MIT, © 2026 Archis Vaze. Conserva este aviso si redistribuyes el componente.

## Compatibilidad de navegadores

- **Chromium** (Chrome, Edge, Brave, Arc, Opera): `backdrop-filter` admite filtros SVG, así que el cristal refracta de verdad (`mode: 'svg'`).
- **Safari, Firefox y el resto**: no aplican filtros SVG en `backdrop-filter`. Se usa un respaldo con desenfoque y saturación más un borde CSS, con las mismas capas (`mode: 'fallback'`); sigue leyéndose como cristal, pero sin curvar el fondo.
- También cae al respaldo si el navegador no tiene un canvas 2D (no se pueden generar los mapas) o con `fallback="force"`.
- `data-mk-liquid="svg|fallback"` en el elemento indica el modo activo.

## Movimiento

- Los botones (`.mk-liquid-glass--button`, `<button>`, `<a href>`, `role="button"`) se pulsan con el rebote de clic del kit.
- Una lente `movable` se levanta al agarrarla (crece a 1,04 con la curva pop) y se asienta al soltarla (curva click). Mover con el puntero no tiene retraso; con teclado o `moveTo`, se desliza 0,35 s con la curva swatch. Todo se interrumpe.
- Los mapas se reconstruyen solo cuando cambia el tamaño o la forma (como mucho una vez por fotograma) y se comparten entre formas idénticas.

## HTML / Astro

```html
<mk-liquid-glass class="mk-liquid-glass mk-liquid-glass--pill" thickness="40" ior="1.9">Cristal</mk-liquid-glass>
<mk-liquid-glass class="mk-liquid-glass mk-liquid-glass--circle" movable label="Lupa"></mk-liquid-glass>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-liquid-glass']);
</script>
```

Las formas son clases: `mk-liquid-glass--pill`, `--button`, `--circle` y `--card`. Colócalo sobre una imagen o contenido con color: el cristal necesita algo detrás que doblar. Una lente movible se mueve dentro de su contenedor posicionado (`offsetParent`).

## React

```tsx
<LiquidGlass variant="pill">Cristal</LiquidGlass>
<LiquidGlass as="button" variant="button" onClick={save}>Guardar</LiquidGlass>
<LiquidGlass variant="circle" movable label="Lupa" onMove={({ x, y }) => setAt({ x, y })} />
```

Las opciones cambian en su sitio, sin crear otro motor; solo `movable` y `label` lo recrean. `as` elige la etiqueta (`div` por defecto), `variant` añade la clase de forma, `unstyled` quita las clases del kit y `instanceRef` expone la instancia.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `thickness` | `thickness` | `48` | Grosor del cristal plano en px (0–400): cuánto se desplaza el fondo. |
| `bezel` | `bezel` | `36` | Ancho del borde curvo en px (1–200); se ajusta al radio de las esquinas. |
| `ior` | `ior` | `1.9` | Índice de refracción (1–4); 1 es aire. |
| `blur` | `blur` | `0.6` | Desenfoque del fondo antes de curvarlo, en px (0–40). |
| `specularOpacity` | `specular-opacity` | `0.6` | Intensidad del brillo del borde (0–1). |
| `specularSaturation` | `specular-saturation` | `4` | Saturación de lo que se ve en el borde iluminado (0–20). |
| `tint` | `tint` | `--mk-bg` | Color del tinte (`--mk-liquid-tint`). |
| `tintOpacity` | `tint-opacity` | `0.16` | Opacidad del tinte (0–1, `--mk-liquid-tint-opacity`). |
| `surface` | `surface` | `squircle` | Perfil del borde: `squircle`, `circle`, `concave` o `lip`. |
| `scale` | `scale` | `1` | Multiplicador del desplazamiento (0–4). |
| `radius` | `radius` | `border-radius` calculado | Radio de las esquinas en px. |
| `lightAngle` | `light-angle` | `60` | Dirección de la luz del borde en grados (90 = desde arriba). |
| `fallback` | `fallback` | `auto` | `force` usa siempre el respaldo de desenfoque. |
| `movable` | `movable` | `false` | Lente arrastrable con puntero y flechas dentro de su contenedor. |
| `label` | `label` | `Lente de cristal` | Nombre accesible de la lente movible (no pisa un `aria-label` existente). |
| `onMove({ x, y })` | — | — | La lente se movió. |

Los valores fuera de rango se acotan; los inválidos vuelven a su valor por defecto.

## Eventos

`mk:move` (burbujea, `detail: { x, y }`): una lente movible se movió (al soltar el puntero y en cada pulsación de flecha). Las coordenadas son el desplazamiento en px desde donde se maquetó.

## Métodos

- `mode`: `'svg'` o `'fallback'`.
- `setOptions(options)`: cambia opciones en su sitio; las claves con `undefined` vuelven a su valor por defecto y las omitidas se conservan.
- `refresh()`: vuelve a medir y reconstruye los mapas si cambió la forma.
- `moveTo(x, y, instant = false)`: coloca una lente movible; se anima salvo `instant` o movimiento reducido.
- `position`: `{ x, y }` actual.
- `destroy()`: quita el filtro SVG, los atributos, variables y estilos, y cancela animaciones.

El módulo exporta además `resolveLiquidOptions` y `radiusFrom`. La óptica pura vive en `refraction.ts` (`SURFACES`, `refractionProfile`, `displacementPixels`, `specularPixels`, `mapsFor`, `supportsLiquidGlass`) y la comparte `glass-switch`.

## Variables CSS

`--mk-liquid-radius` (`--mk-radius-lg`; `full` en pill, `50%` en circle, `xl` en card), `--mk-liquid-tint` (`--mk-bg`), `--mk-liquid-tint-opacity` (0.16), `--mk-liquid-glow`, `--mk-liquid-rim`, `--mk-liquid-edge`, `--mk-liquid-sheen`, `--mk-liquid-shadow`, `--mk-liquid-frost` (8px; el motor lo ajusta según `blur`). El motor escribe `--mk-liquid-filter` (`url(#id)` en modo svg). Con la preferencia de transparencia reducida, el tinte sube a 0.86.

## Accesibilidad

- Es decorativo: no añade roles al contenido; un botón sigue siendo un `<button>` o `<a>`, con su teclado nativo.
- Lente movible: `tabindex="0"` (si no es ya enfocable), `role="group"` (si no tiene rol), `aria-roledescription="lente arrastrable"`, `aria-label` y `aria-keyshortcuts`. Las flechas la mueven 8 px (32 px con Mayús) sin salir de su contenedor.
- Movimiento reducido: no hay levantamiento ni deslizamiento; la lente salta a su posición. El cristal y todas las funciones siguen igual.
- Mantén el contraste del texto sobre el cristal con `tint` y `tintOpacity` cuando el fondo sea muy variable.
