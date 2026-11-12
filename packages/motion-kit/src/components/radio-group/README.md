# RadioGroup

Opciones nativas con selección tonal: píldoras, tarjetas descriptivas y filas de ajustes. El radio del elemento elegido cambia a una cápsula; la marca entra con swatch y cada pulsación responde con press.

```ts
import { createRadioGroup } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/radio-group';

const control = createRadioGroup(document.querySelector('.mk-radio-group'), {
  items: [{value: 'weekly', label: 'Semanal'}, {value: 'monthly', label: 'Mensual', description: 'Un resumen al mes'}],
  value: 'weekly', name: 'frequency', variant: 'card', onChange: console.log,
});
control.setValue('monthly');
```

## Opciones y contrato

`items: { value, label, description?, disabled? }[]`, `variant: pill | card | list` (pill), `value` / `defaultValue` (null), `name`, `label`, `required`, `disabled`, `error`, `entrance` (true: las opciones entran con blur; false las muestra en reposo), `onChange(value)`.

Un valor desconocido o null limpia la selección. Los valores duplicados de items se omiten. Las opciones disabled conservan su semántica nativa y no se pueden elegir con el usuario. El grupo vacío explica que no hay opciones.

La instancia expone `value: string | null`, `setValue(value, notify = false)`, `reset(notify = false)` y `destroy()`. Las escrituras imperativas actualizan el control incluso estando disabled. `setValue` no cambia el valor inicial al que vuelve reset. Las notificaciones usan callbacks y eventos `mk:change` con `detail: { value }`.

## React y HTML

```tsx
import { RadioGroup } from '@yewdiel21/motion-kit/react';

<RadioGroup items={items} value={frequency} onChange={setFrequency} name="frequency" variant="pill" />
```

`value` controla la instancia; `defaultValue` inicia una instancia que conserva sus propios cambios. Las opciones pueden cambiar sin perder la selección no controlada. `items` se compara por contenido: un array nuevo con las mismas opciones no reconstruye el grupo; si el contenido (u otra opción) cambia de verdad, se reconstruye sin repetir la entrada. `instanceRef` recibe la instancia y admite cambiar de objeto ref. Los children y dangerouslySetInnerHTML no se pasan al host porque el motor posee ese DOM.

```html
<mk-radio-group class="mk-radio-group" items='[{"value":"weekly","label":"Semanal"},{"value":"monthly","label":"Mensual"}]' value="weekly" name="frequency"></mk-radio-group>
```

Registra con `defineRadioGroup()` desde `@yewdiel21/motion-kit/elements` o utiliza el auto registro. Los atributos de opciones se pueden cambiar en vivo sin repetir la entrada; el valor imperativo se conserva al cambiar otra opción y un `items` con el mismo JSON (aunque cambie el formato) no reconstruye nada. `disabled="false"` se lee como false. El elemento expone `value`, `setValue`, `reset`.

## Accesibilidad y lifecycle

Se conserva el input nativo, su etiqueta, teclado, tacto, validación y participación en formularios. El reset de formulario es cancelable; el control espera al reset nativo y verifica defaultPrevented. Movimiento reducido conserva toda la funcionalidad. destroy es idempotente y libera animaciones, eventos y timers, elimina solo las partes creadas y restaura los atributos del host. Los temas utilizan DM Sans y tokens --mk-*; el CSS de este componente es independiente de los otros estilos.

