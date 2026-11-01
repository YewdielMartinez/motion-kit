# TemperatureSlider

Rango de temperatura con número rodante, pequeñas marcas y un tinte frío/cálido construido con los tokens del tema. La cifra, el relleno y el pulgar responden inmediatamente al arrastrar.

```ts
import { createTemperatureSlider } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/temperature-slider';

const control = createTemperatureSlider(document.querySelector('.mk-temperature-slider'), {
  value: 22, unit: 'C', label: 'Temperatura deseada', name: 'temperature', onInput: console.log,
});
control.setValue(24);
```

## Opciones y contrato

`unit: C | F` (C), `min` (16 / 60), `max` (30 / 86), `step` (1), `value` / `defaultValue` (22 / 72), `label`, `name`, `disabled`, `error`, `formatValue`, `onInput(value)`, `onChange(value)`.

unit determina el sufijo y los límites predeterminados. Cambiar el atributo o la opción `unit` al crear no convierte el número; `setUnit('F' | 'C', range?, notify?)` sí lo convierte en el mismo control: la cifra y los extremos ruedan y el pulgar se desliza sin desmontar nada. En React, cambiar la prop `unit` usa `setUnit`. Los cambios por código, presets y teclado deslizan el pulgar con la curva swatch del kit; al arrastrar sigue al puntero sin retraso. --mk-temperature-cool y --mk-temperature-hot permiten adaptar los dos extremos con colores semánticos del tema.

La instancia expone `value: number`, `unit`, `setValue(value, notify = false)`, `setUnit(unit, range?, notify = false)`, `reset(notify = false)` y `destroy()`. Las escrituras imperativas actualizan el control incluso estando disabled. `setValue` no cambia el valor inicial al que vuelve reset. Las notificaciones usan callbacks y eventos `mk:input / mk:change` con `detail: { value }`.

## React y HTML

```tsx
import { TemperatureSlider } from '@yewdiel21/motion-kit/react';

<TemperatureSlider value={temperature} onInput={setTemperature} unit="C" name="temperature" />
```

`value` controla la instancia; `defaultValue` inicia una instancia que conserva sus propios cambios. Las opciones pueden cambiar sin perder la selección no controlada. `instanceRef` recibe la instancia y admite cambiar de objeto ref. Los children y dangerouslySetInnerHTML no se pasan al host porque el motor posee ese DOM.

```html
<mk-temperature-slider class="mk-temperature-slider" value="22" unit="C" label="Temperatura deseada" name="temperature"></mk-temperature-slider>
```

Registra con `defineTemperatureSlider()` desde `@yewdiel21/motion-kit/elements` o utiliza el auto registro. Los atributos de opciones se pueden cambiar en vivo; el valor imperativo se conserva al cambiar otra opción. `disabled="false"` se lee como false. El elemento expone `value`, `setValue`, `reset`.

## Accesibilidad y lifecycle

Se conserva el input nativo, su etiqueta, teclado, tacto, validación y participación en formularios. El reset de formulario es cancelable; el control espera al reset nativo y verifica defaultPrevented. Movimiento reducido conserva toda la funcionalidad. destroy es idempotente y libera animaciones, eventos y timers, elimina solo las partes creadas y restaura los atributos del host. Los temas utilizan DM Sans y tokens --mk-*; el CSS de este componente es independiente de los otros estilos.

