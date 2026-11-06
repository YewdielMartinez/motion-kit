# lens-picker

Selector de opciones sobre el anillo de un objetivo: la opción elegida queda de frente y nítida, y las demás se curvan por el arco, giran, retroceden en profundidad y se desenfocan con la distancia.

Origen: anillo 3D rígido (un cono girado 44° sobre el eje vertical, con `rotate3d` y perspectiva CSS reales), escala proyectada en un SVG, `EASE.swatch` al elegir, `EASE.sheet` al lanzar (su pendiente inicial coincide con la velocidad al soltar), `EASE.swatchLight` en recorridos largos, `EASE.click` en la marca, `press` y `shake` de `motion/micro`, y el desenfoque de 16 px del kit en la vista previa.

## HTML / Astro

```html
<mk-lens-picker
  class="mk-lens-picker"
  name="proyecto"
  label="Proyecto"
  value="sala"
  options='[
    { "value": "mirador", "label": "Casa Mirador", "meta": "2019", "image": "/mirador.jpg", "alt": "Casa volada al atardecer" },
    { "value": "sala", "label": "Sala Serena", "meta": "2024", "image": "/sala.jpg", "alt": "Salón luminoso" }
  ]'
></mk-lens-picker>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-lens-picker']);
  document.querySelector('mk-lens-picker').addEventListener('mk:change', (event) => console.log(event.detail.value));
</script>
```

## React

```tsx
<LensPicker options={projects} value={project} onChange={setProject} name="proyecto" label="Proyecto" />
```

Sin vista previa, para valores cortos:

```tsx
<LensPicker options={['24 mm', '35 mm', '50 mm', '85 mm']} defaultValue="50 mm" side="right" spread={13} visible={4} />
```

## Motor

```ts
const picker = createLensPicker(root, { options, value: 'sala', onChange: console.log });
picker.setValue('mirador', true); // true avisa con los callbacks y eventos
picker.setOptions(otras);
picker.update({ radius: 320, ticks: false }); // cambia la presentación sin reconstruir
picker.value; picker.index;
picker.destroy();
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `options` | `options` (JSON) | `[]` | Cadenas u objetos `{ value, label, meta?, index?, image?, alt?, disabled? }`. |
| `value` | `value` | primera activa | Opción elegida. |
| `defaultValue` | `default-value` | | Opción inicial si no hay `value`. |
| `name` | `name` | | Nombre del campo oculto para formularios. |
| `label` | `label` | `Seleccionar` | Nombre accesible de la lista. |
| `side` | `side` | `left` | Lado del anillo; la vista previa ocupa el otro. |
| `radius` | `radius` | según la altura | Radio del anillo en px. |
| `spread` | `spread` | `17` | Grados entre dos opciones. |
| `visible` | `visible` | `3` | Opciones a la vista a cada lado de la elegida. |
| `blur` | `blur` | `5` | Desenfoque en px en los extremos del arco; `0` lo quita. |
| `fade` | `fade` | `0.85` | Cuánto cae la opacidad con la distancia, de 0 a 1. |
| `ticks` | `ticks` | `true` | Escala de marcas y marca de índice. `ticks="false"` las quita. |
| `loop` | `loop` | `false` | Une los extremos. |
| `disabled` | `disabled` | `false` | Desactiva el control y el campo. |
| `color` | `color` | `--mk-text` | Nombres. |
| `metaColor` | `meta-color` | `--mk-muted` | Índice y texto pequeño. |
| `tickColor` | `tick-color` | `--mk-text` | Escala. |
| `markColor` | `mark-color` | `--mk-accent` | Marca de índice. |
| `lineColor` | `line-color` | `--mk-text` | Línea de progreso. |
| `onInput` | evento `mk:input` | | Cambia la opción bajo la marca, también mientras se arrastra. |
| `onChange` | evento `mk:change` | | La elección queda decidida: al soltar, hacer clic o pulsar una tecla. |

Los eventos llevan `detail: { value, index, option }`. El campo oculto emite además `input` y `change` nativos. El valor ya es definitivo al soltar, aunque el anillo siga girando por inercia.

En cada opción, `index` sustituye al número por defecto (`01`, `02`…) e `index: ''` lo oculta. La línea bajo la opción enfocada indica su posición en la lista.

## Vista previa

Con `image` en las opciones se crea una vista previa: todas las imágenes quedan apiladas y decodificadas de antemano, así que cambiar no las recarga ni produce parpadeos. La imagen anterior sigue opaca debajo hasta que la nueva la cubre, y el cambio se puede interrumpir en cualquier momento.

Para colocarla tú o usar otro contenido, añade el hueco dentro de la raíz. Sus hijos con `data-value` son las capas:

```html
<mk-lens-picker class="mk-lens-picker" options="…">
  <div data-mk-lens-preview>
    <video data-value="mirador" src="/mirador.mp4" muted autoplay loop></video>
    <img data-value="sala" src="/sala.jpg" alt="Salón luminoso" />
  </div>
</mk-lens-picker>
```

## Variables CSS

`--mk-lens-height` (altura del anillo), `--mk-lens-size` (tamaño del nombre en foco), `--mk-lens-row` (alto de cada opción, 44 px como mínimo), `--mk-lens-color`, `--mk-lens-meta`, `--mk-lens-tick`, `--mk-lens-mark`, `--mk-lens-line` y `--mk-lens-preview-radius`.

Por debajo de 544 px de ancho, la vista previa se coloca encima del anillo.

## Accesibilidad

Es un `listbox` vertical con `aria-activedescendant`, igual que `wheel-picker`, más un campo oculto para formularios y una región `status` que anuncia cada elección. Todas las opciones siguen en el árbol de accesibilidad aunque no se vean, con `aria-posinset` y `aria-setsize`.

Teclado: flechas, `PageUp`/`PageDown` (tantas opciones como `visible`), `Home`/`End` y búsqueda por las primeras letras. Una opción desactivada se salta, y al hacer clic en ella tiembla. `form.reset()` vuelve al valor inicial.

Con arrastre, rueda o tacto, el anillo sigue al puntero sin retardo; arrastrar en vertical gira el anillo y en horizontal desplaza la página. Al llegar a un extremo, la rueda vuelve a mover la página.

Con movimiento reducido no hay inercia ni desenfoque y los cambios son instantáneos. El arco y todas las funciones se mantienen.
