# Morphing page dots

Indicador de páginas: una píldora se estira hacia el nuevo índice y su cola alcanza el destino con `EASE.swatch`. Los puntos siguen siendo botones nativos de 44px con foco visible y `aria-current="page"`. No inicia reproducción automática ni crea diapositivas.

```ts
import { createMorphingPageDots } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/morphing-page-dots';
const dots = createMorphingPageDots(document.querySelector('#pages'), {
  count: 4, value: 0, pageIds: ['slide-a', 'slide-b', 'slide-c', 'slide-d'],
  onChange: (index) => showSlide(index),
});
dots.setValue(2, true);
// dots.destroy();
```

`MorphingPageDotsOptions`: `count` (5, entre 1–20), `value` (índice desde 0), `label` (Páginas), `labels` (nombres de cada página), `pageIds` (aria-controls opcional), `disabled`, `onChange(index)`. `MorphingPageDotsInstance`: `setValue(index, notify = false)`, `value`, `destroy()`. Emite `mk:change` con `{value}` al notificar. Flechas izquierda/derecha recorren y seleccionan con wrapping; Home/End van a los extremos. Respeta RTL. La app debe mantener las diapositivas y su contenido accesible sincronizados.

```tsx
<MorphingPageDots count={slides.length} value={index} onChange={setIndex} />
```

React admite `value` controlado o `defaultValue`, `instanceRef` y atributos de div. El estado controlado sigue siendo la autoridad si se rechaza el cambio. El motor posee todos los hijos; `children` y `dangerouslySetInnerHTML` se filtran también en ejecución.

```html
<mk-morphing-page-dots count="4" value="0" labels='["Sierra","Lago","Pinar","Dunas"]'></mk-morphing-page-dots>
```

`defineMorphingPageDots()` registra `MkMorphingPageDotsElement`; atributos `count`, `value`, `label`, `labels` (JSON), `page-ids` (JSON), `disabled`. Conserva la selección al cambiar presentación o reconectar; un cambio del atributo `value` la reemplaza. Movimiento reducido coloca la píldora directamente. `destroy()` elimina observers, animaciones, eventos y devuelve los nodos/atributos originales.
