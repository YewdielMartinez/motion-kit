# bidirectional-slider

Control de volumen o balance con relleno desde un origen, burbuja animada y teclado nativo.

## Instalación

```tsx
import '@yewdiel21/motion-kit/css';
import { BidirectionalSlider } from '@yewdiel21/motion-kit/react';
```

```sh
npx @yewdiel21/motion-kit add bidirectional-slider --react --elements
```

## React

```tsx
<BidirectionalSlider label="Volumen" min={0} max={100} origin={0} value={volume} icons="volume" onInput={setVolume} formatValue={n => `${n}%`} />
```

Los callbacks del ejemplo (`ask`, `run`, `setTool`, `setVolume`) pertenecen a tu aplicación. React acepta `className`, `style` y atributos HTML. Los componentes con estado exponen `instanceRef` (excepto PillButton).

## HTML / Astro

```html
<mk-bidirectional-slider label="Balance" min="-100" max="100" value="0"></mk-bidirectional-slider>
<script type="module">
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-bidirectional-slider']);
</script>
```

En Astro usa un `<script>` procesado por Astro. En HTML directo el import requiere bundler o import map. También puedes usar `import { createBidirectionalSlider } from '@yewdiel21/motion-kit'` y llamar a la factory con el contenedor y las mismas opciones. Al desmontar, llama a `instance.destroy()`.

## Opciones

min: -100. max: 100. origin: 0. step: 1. value: origen. icons: signs, volume o false (atributo icons="none"). disabled, name, label. onInput(value): arrastre. onChange(value): confirmación. Instancia: setValue(value, notify?), reset(notify?), value.

Los nombres camelCase se escriben como atributos kebab-case. Los arrays y objetos se pasan como JSON. Los booleanos aceptan atributo vacío o `"false"`.

## Estilos y accesibilidad

Variables: Usa los colores semánticos --mk-text, --mk-accent y --mk-surface-3..

Respeta los colores del tema, foco visible y `prefers-reduced-motion`. Los gráficos incluyen una tabla accesible y selección con flechas, Home, End y Escape. Heatmap usa arriba/abajo para un día e izquierda/derecha para una semana. Toolbar usa flechas y Home/End; OrbitMenu cierra con Escape y devuelve el foco. Los controles conservan nombres accesibles; VoiceDots anuncia los estados sin leer cada fotograma.
