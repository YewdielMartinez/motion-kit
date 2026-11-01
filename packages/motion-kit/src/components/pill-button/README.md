# pill-button

Botón píldora cuyo fondo se reúne alrededor del icono al pasar el puntero, enfocar o tocar.

## Instalación

```tsx
import '@yewdiel21/motion-kit/css';
import { PillButton } from '@yewdiel21/motion-kit/react';
```

```sh
npx @yewdiel21/motion-kit add pill-button --react --elements
```

## React

```tsx
<PillButton onClick={ask}>Haz una pregunta</PillButton>
```

Los callbacks del ejemplo (`ask`, `run`, `setTool`, `setVolume`) pertenecen a tu aplicación. React acepta `className`, `style` y atributos HTML. Los componentes con estado exponen `instanceRef` (excepto PillButton).

## HTML / Astro

```html
<mk-pill-button><button type="button">Haz una pregunta</button></mk-pill-button>
<script type="module">
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-pill-button']);
</script>
```

En Astro usa un `<script>` procesado por Astro. En HTML directo el import requiere bundler o import map. También puedes usar `import { createPillButton } from '@yewdiel21/motion-kit'` y llamar a la factory con el contenedor y las mismas opciones. Al desmontar, llama a `instance.destroy()`.

## Opciones

expand: invierte la animación (false). icon: marcado del icono en vanilla o ReactNode en React.

Los nombres camelCase se escriben como atributos kebab-case. Los arrays y objetos se pasan como JSON. Los booleanos aceptan atributo vacío o `"false"`.

## Estilos y accesibilidad

Variables: --mk-pill-height, --mk-pill-dot, --mk-pill-ink, --mk-pill-on-ink.

Respeta los colores del tema, foco visible y `prefers-reduced-motion`. Los gráficos incluyen una tabla accesible y selección con flechas, Home, End y Escape. Heatmap usa arriba/abajo para un día e izquierda/derecha para una semana. Toolbar usa flechas y Home/End; OrbitMenu cierra con Escape y devuelve el foco. Los controles conservan nombres accesibles; VoiceDots anuncia los estados sin leer cada fotograma.
