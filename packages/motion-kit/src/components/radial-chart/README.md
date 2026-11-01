# radial-chart

Totales en anillos concéntricos o medidor con extremos redondeados y avance animado.

## Instalación

```tsx
import '@yewdiel21/motion-kit/css';
import { RadialChart } from '@yewdiel21/motion-kit/react';
```

```sh
npx @yewdiel21/motion-kit add radial-chart --react --elements
```

## React

```tsx
<RadialChart data={[{ label: "Crear", value: 72, max: 100 }, { label: "Aprender", value: 56, max: 100 }]} sweep={270} />
```

Los callbacks del ejemplo (`ask`, `run`, `setTool`, `setVolume`) pertenecen a tu aplicación. React acepta `className`, `style` y atributos HTML. Los componentes con estado exponen `instanceRef` (excepto PillButton).

## HTML / Astro

```html
<mk-radial-chart max="100" data='[{"label":"Crear","value":72},{"label":"Aprender","value":56}]'></mk-radial-chart>
<script type="module">
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-radial-chart']);
</script>
```

En Astro usa un `<script>` procesado por Astro. En HTML directo el import requiere bundler o import map. También puedes usar `import { createRadialChart } from '@yewdiel21/motion-kit'` y llamar a la factory con el contenedor y las mismas opciones. Al desmontar, llama a `instance.destroy()`.

## Opciones

data: {label, value, max?, color?}[]. max: mayor valor si no se indica una meta. sweep: 360 grados (270 para gauge). size: 240 px. thickness: automático hasta 16 px. totalLabel: Total. legend: true.

Todos los gráficos aceptan `label`, `emptyLabel` y `formatValue`. Se actualizan con `update(options)` sin desmontarse; `select(index | null)` y `selected` controlan la selección (en heatmap se usa una fecha). `onSelect` también emite `mk:select`.

Los nombres camelCase se escriben como atributos kebab-case. Los arrays y objetos se pasan como JSON. Los booleanos aceptan atributo vacío o `"false"`.

## Estilos y accesibilidad

Variables: --mk-chart-1…8, --mk-chart-surface.

Respeta los colores del tema, foco visible y `prefers-reduced-motion`. Los gráficos incluyen una tabla accesible y selección con flechas, Home, End y Escape. Heatmap usa arriba/abajo para un día e izquierda/derecha para una semana. Toolbar usa flechas y Home/End; OrbitMenu cierra con Escape y devuelve el foco. Los controles conservan nombres accesibles; VoiceDots anuncia los estados sin leer cada fotograma.

## Medidor segmentado · 0.16

```tsx
<RadialChart sweep={180} segments={18} thickness={30} center="percent"
  totalLabel="Crecimiento" legend={false}
  data={[{ label: 'Ventas', value: 70.8, max: 100 }]} />
```

`segments` divide cada anillo en sectores (0 conserva el trazo continuo). `center="percent"` muestra el avance hacia la meta; por defecto muestra el valor. En HTML se usan los mismos atributos. Los datos se interpolan sobre los segmentos y conservan los valores exactos en la tabla accesible.
