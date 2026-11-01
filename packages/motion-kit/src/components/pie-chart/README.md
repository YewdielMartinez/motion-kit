# pie-chart

Gráfica circular o donut con entrada de barrido, selección expansiva y total animado.

## Instalación

```tsx
import '@yewdiel21/motion-kit/css';
import { PieChart } from '@yewdiel21/motion-kit/react';
```

```sh
npx @yewdiel21/motion-kit add pie-chart --react --elements
```

## React

```tsx
<PieChart label="Ventas" data={[{ label: "Tienda", value: 60 }, { label: "Web", value: 40 }]} />
```

Los callbacks del ejemplo (`ask`, `run`, `setTool`, `setVolume`) pertenecen a tu aplicación. React acepta `className`, `style` y atributos HTML. Los componentes con estado exponen `instanceRef` (excepto PillButton).

## HTML / Astro

```html
<mk-pie-chart label="Ventas" data='[{"label":"Tienda","value":60},{"label":"Web","value":40}]'></mk-pie-chart>
<script type="module">
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-pie-chart']);
</script>
```

En Astro usa un `<script>` procesado por Astro. En HTML directo el import requiere bundler o import map. También puedes usar `import { createPieChart } from '@yewdiel21/motion-kit'` y llamar a la factory con el contenedor y las mismas opciones. Al desmontar, llama a `instance.destroy()`.

## Opciones

data: {label, value, color?}[]. donut: 0.62 (0 para pie). gap: 1.5 grados. size: 240 px. totalLabel: Total. legend: true. Se omiten valores no finitos o no positivos.

Todos los gráficos aceptan `label`, `emptyLabel` y `formatValue`. Se actualizan con `update(options)` sin desmontarse; `select(index | null)` y `selected` controlan la selección (en heatmap se usa una fecha). `onSelect` también emite `mk:select`.

Los nombres camelCase se escriben como atributos kebab-case. Los arrays y objetos se pasan como JSON. Los booleanos aceptan atributo vacío o `"false"`.

## Estilos y accesibilidad

Variables: --mk-chart-1…8, --mk-chart-surface.

Respeta los colores del tema, foco visible y `prefers-reduced-motion`. Los gráficos incluyen una tabla accesible y selección con flechas, Home, End y Escape. Heatmap usa arriba/abajo para un día e izquierda/derecha para una semana. Toolbar usa flechas y Home/End; OrbitMenu cierra con Escape y devuelve el foco. Los controles conservan nombres accesibles; VoiceDots anuncia los estados sin leer cada fotograma.
