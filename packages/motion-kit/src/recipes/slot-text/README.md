# slot-text

Cuando el texto cambia, cada letra distinta sale rodando y entra la nueva (300 ms, curva con rebote `cubic-bezier(.34,1.56,.64,1)`), con una inclinación determinista de hasta 5° y 45 ms entre letras; el ancho de cada letra se ajusta. Las letras se agrupan por palabra para que el texto parta línea entre palabras.

## Vanilla / Astro

```html
<h1><span data-mk="slot-text" id="saludo">Hola</span></h1>
```

```js
const slot = createSlotText(document.getElementById('saludo'));
slot.set('Hello');
```

Los lectores de pantalla leen una copia en texto plano (`.mk-sr-only`); las letras animadas van con `aria-hidden`. Importa la CSS del paquete o solo la de esta receta: `@yewdiel21/motion-kit/css/recipes/slot-text` (con tokens, `css/tokens`; también en capa: `css/layered/recipes/slot-text`). Sin ella las letras se ven duplicadas.

## React

```tsx
<SlotText text={idioma === 'es' ? 'Hola' : 'Hello'} />
```

`SlotText` acepta además las props HTML de un `<span>` (`className`, `style`, `aria-live`, `data-*`…) y `accessibleCopy`: `true` (por defecto) añade la copia oculta con `text`, un `string` lee ese texto en su lugar y `false` no añade copia (etiqueta tú el elemento).

```tsx
<SlotText text={estado} aria-live="polite" accessibleCopy={`Estado: ${estado}`} />
```

Con el hook, el elemento no debe tener hijos propios: `useSlotText(ref, texto)` sobre `<span ref={ref} />`.

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `direction` | `'down'` | Hacia dónde ruedan las letras |
| `duration` | `300` | ms por letra |
| `stagger` | `45` | ms entre letras |
| `exitOffset` | `50` | ms entre la salida de la letra vieja y la entrada de la nueva |
| `colorFade` | `280` | ms del fundido de cada letra |
| `maxTilt` | `5` | Inclinación máxima, grados |
| `text` | texto del elemento | Texto inicial (para frameworks) |

## Controles

`set(texto)`, `text`, `destroy()` (deja el texto actual como texto plano)

Con movimiento reducido escribe el texto nuevo sin animar.
