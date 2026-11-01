# sankey-chart

Flujos entre etapas con enlaces proporcionales a su valor, entrada escalonada y selección de recorridos.

## Instalación

```tsx
import '@yewdiel21/motion-kit/css';
import { SankeyChart } from '@yewdiel21/motion-kit/react';
```

```sh
npx @yewdiel21/motion-kit add sankey-chart --react --elements
```

## React

```tsx
<SankeyChart nodes={[{ id: "visitas", label: "Visitas" }, { id: "ventas", label: "Ventas" }]} links={[{ source: "visitas", target: "ventas", value: 42 }]} />
```

Los callbacks del ejemplo (`ask`, `run`, `setTool`, `setVolume`) pertenecen a tu aplicación. React acepta `className`, `style` y atributos HTML. Los componentes con estado exponen `instanceRef` (excepto PillButton).

## HTML / Astro

```html
<mk-sankey-chart nodes='[{"id":"visitas","label":"Visitas"},{"id":"ventas","label":"Ventas"}]' links='[{"source":"visitas","target":"ventas","value":42}]'></mk-sankey-chart>
<script type="module">
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-sankey-chart']);
</script>
```

En Astro usa un `<script>` procesado por Astro. En HTML directo el import requiere bundler o import map. También puedes usar `import { createSankeyChart } from '@yewdiel21/motion-kit'` y llamar a la factory con el contenedor y las mismas opciones. Al desmontar, llama a `instance.destroy()`.

## Opciones

nodes: {id, label?, color?}[]. links: {source, target, value}[]. height: 320 px. nodeWidth: 12 px. nodePadding: 14 px. Usa un grafo dirigido sin ciclos; se omiten enlaces inválidos, no positivos o sin nodo.

Todos los gráficos aceptan `label`, `emptyLabel` y `formatValue`. Se actualizan con `update(options)` sin desmontarse; `select(index | null)` y `selected` controlan la selección (en heatmap se usa una fecha). `onSelect` también emite `mk:select`.

Los nombres camelCase se escriben como atributos kebab-case. Los arrays y objetos se pasan como JSON. Los booleanos aceptan atributo vacío o `"false"`.

## Estilos y accesibilidad

Variables: --mk-chart-1…8, --mk-chart-surface.

Respeta los colores del tema, foco visible y `prefers-reduced-motion`. Los gráficos incluyen una tabla accesible y selección con flechas, Home, End y Escape. Heatmap usa arriba/abajo para un día e izquierda/derecha para una semana. Toolbar usa flechas y Home/End; OrbitMenu cierra con Escape y devuelve el foco. Los controles conservan nombres accesibles; VoiceDots anuncia los estados sin leer cada fotograma.
