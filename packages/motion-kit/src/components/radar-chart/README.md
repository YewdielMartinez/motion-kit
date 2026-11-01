# radar-chart

Perfiles sobre ejes radiales con áreas rellenas, transición de datos y selección por eje.

## Instalación

```tsx
import '@yewdiel21/motion-kit/css';
import { RadarChart } from '@yewdiel21/motion-kit/react';
```

```sh
npx @yewdiel21/motion-kit add radar-chart --react --elements
```

## React

```tsx
<RadarChart axes={["Diseño", "Rapidez", "Calidad"]} series={[{ name: "Norte", values: [8, 6, 9] }]} max={10} />
```

Los callbacks del ejemplo (`ask`, `run`, `setTool`, `setVolume`) pertenecen a tu aplicación. React acepta `className`, `style` y atributos HTML. Los componentes con estado exponen `instanceRef` (excepto PillButton).

## HTML / Astro

```html
<mk-radar-chart axes="Diseño,Rapidez,Calidad" series='[{"name":"Norte","values":[8,6,9]}]'></mk-radar-chart>
<script type="module">
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-radar-chart']);
</script>
```

En Astro usa un `<script>` procesado por Astro. En HTML directo el import requiere bundler o import map. También puedes usar `import { createRadarChart } from '@yewdiel21/motion-kit'` y llamar a la factory con el contenedor y las mismas opciones. Al desmontar, llama a `instance.destroy()`.

## Opciones

axes: al menos 3 etiquetas. series: {name, values, color?}[]. max: automático. levels: 4. grid: polygon o circle. size: 300 px. legend: true. Los valores null son datos ausentes.

Todos los gráficos aceptan `label`, `emptyLabel` y `formatValue`. Se actualizan con `update(options)` sin desmontarse; `select(index | null)` y `selected` controlan la selección (en heatmap se usa una fecha). `onSelect` también emite `mk:select`.

Los nombres camelCase se escriben como atributos kebab-case. Los arrays y objetos se pasan como JSON. Los booleanos aceptan atributo vacío o `"false"`.

## Estilos y accesibilidad

Variables: --mk-chart-1…8, --mk-chart-surface.

Respeta los colores del tema, foco visible y `prefers-reduced-motion`. Los gráficos incluyen una tabla accesible y selección con flechas, Home, End y Escape. Heatmap usa arriba/abajo para un día e izquierda/derecha para una semana. Toolbar usa flechas y Home/End; OrbitMenu cierra con Escape y devuelve el foco. Los controles conservan nombres accesibles; VoiceDots anuncia los estados sin leer cada fotograma.
