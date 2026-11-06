# ambient-bar

Barra de pestañas flotante que refleja lo que hay detrás: una cápsula translúcida con un filo fino, iluminado y multicolor que toma los colores del contenido mientras pasa por debajo.

Origen: la bandeja inferior de las apps de vídeo. Selección con la curva del kit `EASE.swatch` (`.38,.49,0,1.5`, 420–500 ms), pulsación `press` (Melonmind `buttonClickAnimation`) y cifras con `rollDigits`.

El reflejo son tres capas, y las dos primeras no necesitan nada del contenido:

1. **Cuerpo**: `backdrop-filter` con desenfoque y tinte.
2. **Filo**: un anillo enmascarado con su propio `backdrop-filter` (desenfoque fuerte, saturación, brillo). Muestra lo que hay de verdad detrás, así que funciona sobre cualquier contenido y sigue cada píxel del scroll sin muestrear nada.
3. **`source`** (opcional): una imagen, vídeo o lienzo se dibuja en un canvas diminuto de cuatro columnas que alimenta `--mk-ambient-1..4`, para un resplandor más fuerte que también se derrama fuera de la barra.

## HTML / Astro

```html
<mk-ambient-bar class="mk-ambient-bar" label="Principal" default-value="inicio">
  <a href="/" data-value="inicio"><span class="mk-icon" aria-hidden="true">home</span><span>Inicio</span></a>
  <a href="/clips" data-value="clips" data-badge="3"><span class="mk-icon" aria-hidden="true">video_library</span><span>Clips</span></a>
  <a href="/buscar" data-value="buscar"><span class="mk-icon" aria-hidden="true">search</span><span>Buscar</span></a>
  <a href="/yo" data-value="perfil"><img src="/avatar.png" alt="" /><span>Mi perfil</span></a>
</mk-ambient-bar>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-ambient-bar']);
  document.querySelector('mk-ambient-bar').addEventListener('mk:change', (event) => console.log(event.detail.value));
</script>
```

O con `items='[{"value":"inicio","label":"Inicio","icon":"home"}]'`. Con una fuente: `source="#pantalla"`.

## React

```tsx
<AmbientBar
  mode="tabs"
  items={[
    { value: 'inicio', label: 'Inicio', icon: 'home' },
    { value: 'clips', label: 'Clips', icon: 'video_library', badge: 3 },
    { value: 'perfil', label: 'Mi perfil', avatar: '/avatar.png' },
  ]}
  value={tab}
  onChange={setTab}
  source={videoRef}
/>
```

`icon` también admite cualquier nodo de React.

## JavaScript

```ts
const bar = createAmbientBar(document.querySelector('nav'), { items, position: 'fixed', onChange: (value) => go(value) });
bar.select('clips');
bar.setBadge('clips', 12);
bar.setSource(document.querySelector('video'));
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `items` | `items` (JSON) | | `{ value, label, icon, href, badge, avatar, disabled }`. Sin él, usa los enlaces y botones de la raíz. |
| `value` | `value` | | Pestaña elegida. Cambiar el atributo mueve la píldora. |
| `defaultValue` | `default-value` | la marcada, si no la primera | Pestaña elegida al empezar. |
| `onChange` | | | `(value, item)` al elegir otra pestaña. |
| `source` | `source` (selector) | | `img`, `video` o `canvas` del que tomar la luz. En React también una ref. |
| `sampleRate` | `sample-rate` | `4` | Lecturas por segundo de vídeo y lienzo. `0`: solo al cargar, al buscar o con `sample()`. |
| `intensity` | `intensity` | `1` | Fuerza del filo y del resplandor; `0` apaga el reflejo. |
| `rim` | `rim` | `1.5` | Grosor del filo en px. |
| `blur` | `blur` | `20` | Desenfoque del cuerpo en px. |
| `position` | `position` | `'absolute'` | `'absolute'` (dentro del antepasado posicionado), `'fixed'` (la ventana) o `'static'` (en el flujo). |
| `hideOnScroll` | `hide-on-scroll` | `false` | Se va al bajar y vuelve al subir. |
| `scroller` | `scroller` (selector) | la ventana | Qué observa `hideOnScroll`. Vale un antepasado del scroller real, como un `mk-scroll-area`. |
| `mode` | `mode` | `'nav'` | `'nav'`: enlaces con `aria-current`. `'tabs'`: `tablist` con `aria-selected`. |
| `label` | `label` | `'Principal'` / `'Secciones'` | Nombre accesible. |
| `entrance` | `entrance` | `true` | Sube y sale del desenfoque al crearse. |
| `barColor`, `pillColor`, `textColor`, `activeTextColor`, `badgeColor`, `badgeTextColor` | `bar-color`… | tokens | Colores. |

En una pestaña del marcado, `data-value` da su valor y `data-badge` su insignia (`data-badge` vacío es un punto). Una insignia con `0`, `false`, `null` o `''` no se muestra.

Instancia: `select(value, notify?)`, `setBadge(value, badge)`, `setSource(source)`, `setScroller(scroller)`, `sample()`, `refresh()`, `value`, `index`, `items`, `destroy()`.

Evento `mk:change`, con `{ value, index, item, element, originalEvent }`. `preventDefault()` en `originalEvent` evita que un enlace navegue.

## Variables CSS

`--mk-ambient-bar-radius`, `-pad`, `-width`, `-gutter`, `-offset`, `-item-height`, `-rim`, `-blur`, `-intensity`, `-tint`, `-solid`, `-edge`, `-pill`, `-hover`, `-text`, `-active-text`, `-badge`, `-badge-text`, `-rim-filter`, `-glow-filter`, `-sheen`.

`--mk-ambient-1` a `--mk-ambient-4` llevan los colores muestreados, de izquierda a derecha, y se funden entre sí (son propiedades registradas). Puedes leerlos desde dentro de la barra o escribirlos tú.

## El filtro y sus condiciones

- La raíz y sus antepasados no deben tener `filter`, `opacity` menor que 1, `mask`, `clip-path`, `mix-blend-mode` ni `backdrop-filter`, salvo que el contenido a reflejar esté dentro de ese antepasado: cualquiera de ellos es una raíz de fondo y el filo dejaría de ver la página. Por eso la barra se desliza con `translate` y nunca se desvanece.
- Dentro de un panel oculto con `visibility: hidden` la barra no se pinta, aunque sea `fixed`, y tampoco muestrea ni reacciona al scroll.
- Una fuente de otro origen sin CORS deja el canvas contaminado: la barra sigue en silencio con el cuerpo y el filo.
- Sobre fondos claros el filo oscurece y satura en lugar de aclarar, y la línea fina del borde garantiza que siempre se vea.
- Sin `backdrop-filter`, o con `prefers-reduced-transparency`, es una barra tonal sólida.

## Accesibilidad

`<nav>` con enlaces y `aria-current`, o `role="tablist"` con pestañas y `aria-selected`. Una sola parada de tabulación; flechas, Inicio y Fin. En `tabs` la selección sigue a las flechas; en `nav` las flechas solo mueven el foco y Enter sigue el enlace. Los objetivos táctiles miden 52 px.

Arrastrar por la barra mueve la píldora al instante y elige al soltar, como si se tocara esa pestaña; un movimiento vertical se deja al scroll de la página. Si se cancela, la píldora vuelve a su sitio. Enfocar la barra la devuelve si estaba oculta, y no se oculta con foco de teclado dentro.

Con movimiento reducido todo cambia al instante, sin deslizamiento ni fundido de color, se conservan todas las funciones y el muestreo baja a una vez por segundo como máximo. `destroy()` detiene el muestreo, suelta el puntero y deja el DOM como estaba.
