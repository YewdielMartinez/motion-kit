# toolbar

Barra de herramientas con selector elástico tipo slime, etiquetas flotantes y navegación con flechas.

## Instalación

```tsx
import '@yewdiel21/motion-kit/css';
import { Toolbar } from '@yewdiel21/motion-kit/react';
```

```sh
npx @yewdiel21/motion-kit add toolbar --react --elements
```

## React

```tsx
<Toolbar value={tool} onChange={setTool} aria-label="Herramientas"><button data-mk-tool="draw" aria-label="Dibujar">✎</button><button data-mk-tool="erase" aria-label="Borrar">⌫</button></Toolbar>
```

Los callbacks del ejemplo (`ask`, `run`, `setTool`, `setVolume`) pertenecen a tu aplicación. React acepta `className`, `style` y atributos HTML. Los componentes con estado exponen `instanceRef` (excepto PillButton).

## HTML / Astro

```html
<mk-toolbar aria-label="Herramientas" value="draw"><button data-mk-tool="draw" aria-label="Dibujar">✎</button><button data-mk-tool="erase" aria-label="Borrar">⌫</button></mk-toolbar>
<script type="module">
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-toolbar']);
</script>
```

En Astro usa un `<script>` procesado por Astro. En HTML directo el import requiere bundler o import map. También puedes usar `import { createToolbar } from '@yewdiel21/motion-kit'` y llamar a la factory con el contenedor y las mismas opciones. Al desmontar, llama a `instance.destroy()`.

## Opciones

value: data-mk-tool elegido. orientation: vertical (por defecto) u horizontal. tips: etiquetas (true). onChange(value): selección del usuario. Instancia: setValue(value, notify?), value.

Los nombres camelCase se escriben como atributos kebab-case. Los arrays y objetos se pasan como JSON. Los booleanos aceptan atributo vacío o `"false"`.

## Estilos y accesibilidad

Variables: --mk-toolbar-tool, --mk-toolbar-rail, --mk-toolbar-blob, --mk-toolbar-on-rail, --mk-toolbar-on-blob.

Respeta los colores del tema, foco visible y `prefers-reduced-motion`. Los gráficos incluyen una tabla accesible y selección con flechas, Home, End y Escape. Heatmap usa arriba/abajo para un día e izquierda/derecha para una semana. Toolbar usa flechas y Home/End; OrbitMenu cierra con Escape y devuelve el foco. Los controles conservan nombres accesibles; VoiceDots anuncia los estados sin leer cada fotograma.
