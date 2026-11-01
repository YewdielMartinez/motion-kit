# RatingScale

Una escala de feedback, distinta de star-rating: once opciones numéricas 0–10 para NPS o cinco caras con etiquetas para sentimiento. Una cápsula oscura identifica la respuesta elegida y la cifra/caption cambia con rollDigits.

```ts
import { createRatingScale } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/rating-scale';

const control = createRatingScale(document.querySelector('.mk-rating-scale'), {
  name: 'recommend', label: '¿Lo recomendarías?', value: null, onChange: console.log,
});
control.setValue(8);
```

## Opciones y contrato

`variant: numbered | sentiment` (numbered), `min` (0 o 1), `max` (10 o 5), `labels`, `value` / `defaultValue` (null), `name`, `label`, `required`, `disabled`, `error`, `onChange(value)`.

Cero es una respuesta válida; null significa sin respuesta. Los valores se redondean y limitan al rango. La escala admite hasta 21 opciones. mk:change entrega un número o null, también en el elemento personalizado.

La instancia expone `value: number | null`, `setValue(value, notify = false)`, `reset(notify = false)` y `destroy()`. Las escrituras imperativas actualizan el control incluso estando disabled. `setValue` no cambia el valor inicial al que vuelve reset. Las notificaciones usan callbacks y eventos `mk:change` con `detail: { value }`.

## React y HTML

```tsx
import { RatingScale } from '@yewdiel21/motion-kit/react';

<RatingScale value={score} onChange={setScore} name="recommend" />
<RatingScale variant="sentiment" value={feeling} onChange={setFeeling} />
```

`value` controla la instancia; `defaultValue` inicia una instancia que conserva sus propios cambios. Las opciones pueden cambiar sin perder la selección no controlada. `instanceRef` recibe la instancia y admite cambiar de objeto ref. Los children y dangerouslySetInnerHTML no se pasan al host porque el motor posee ese DOM.

```html
<mk-rating-scale class="mk-rating-scale" name="recommend" label="¿Lo recomendarías?" value="8"></mk-rating-scale>
```

Registra con `defineRatingScale()` desde `@yewdiel21/motion-kit/elements` o utiliza el auto registro. Los atributos de opciones se pueden cambiar en vivo; el valor imperativo se conserva al cambiar otra opción. `disabled="false"` se lee como false. El elemento expone `value`, `setValue`, `reset`.

## Accesibilidad y lifecycle

Se conserva el input nativo, su etiqueta, teclado, tacto, validación y participación en formularios. El reset de formulario es cancelable; el control espera al reset nativo y verifica defaultPrevented. Movimiento reducido conserva toda la funcionalidad. destroy es idempotente y libera animaciones, eventos y timers, elimina solo las partes creadas y restaura los atributos del host. Los temas utilizan DM Sans y tokens --mk-*; el CSS de este componente es independiente de los otros estilos.

