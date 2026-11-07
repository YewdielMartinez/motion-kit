# Stepper

Navegación de progreso para workflows, con marcadores horizontales, verticales, compactos o puntos. El paso actual cambia su radio y la marca entra con pop; las filas llegan con blur escalonado. El contenido de cada paso pertenece a la aplicación, distinto del motor de paneles steps.

```ts
import { createStepper } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/stepper';

const control = createStepper(document.querySelector('.mk-stepper'), {
  items: [{label: 'Cuenta'}, {label: 'Perfil'}, {label: 'Listo'}],
  value: 0, label: 'Alta', onChange: renderCurrentStep,
});
control.next();
control.previous();
control.setValue(2);
```

## Opciones y contrato

`items: { label, description?, disabled?, completed?, error? }[]`, `variant: horizontal | vertical | compact | dots` (horizontal), `value` / `defaultValue` (índice desde 0), `linear`, `disabled`, `readOnly`, `label`, `name`, `onChange(index)`.

`readOnly` lo deja como indicador: los pasos son texto (sin botones, sin hover ni paradas de tabulación y sin el aspecto atenuado de `disabled`), el actual lleva aria-current=step y el estado de cada paso se lee en texto oculto. El valor sigue cambiando con `setValue`, `next` y `previous`. Atributo: `read-only`.

Los botones tienen type=button y solo uno lleva aria-current=step. linear permite entrar al siguiente paso habilitado y volver a los visitados. next/previous omiten pasos disabled. setValue permite a la app navegar de forma explícita; las opciones disabled bloquean los gestos del usuario, no las actualizaciones imperativas. name añade un input oculto con el índice. La lista vacía indica que no hay pasos.

La instancia expone `value: number`, `setValue(value, notify = false)`, `reset(notify = false)` y `destroy()`. Las escrituras imperativas actualizan el control incluso estando disabled. `setValue` no cambia el valor inicial al que vuelve reset. Las notificaciones usan callbacks y eventos `mk:change` con `detail: { value }`.

## React y HTML

```tsx
import { Stepper } from '@yewdiel21/motion-kit/react';

<Stepper items={steps} value={step} onChange={setStep} variant="compact" />
<section>{panels[step]}</section>
```

`value` controla la instancia; `defaultValue` inicia una instancia que conserva sus propios cambios. Las opciones pueden cambiar sin perder la selección no controlada. `instanceRef` recibe la instancia y admite cambiar de objeto ref. Los children y dangerouslySetInnerHTML no se pasan al host porque el motor posee ese DOM.

```html
<mk-stepper class="mk-stepper" items='[{"label":"Cuenta"},{"label":"Perfil"},{"label":"Listo"}]' value="0" variant="horizontal"></mk-stepper>
```

Registra con `defineStepper()` desde `@yewdiel21/motion-kit/elements` o utiliza el auto registro. Los atributos de opciones se pueden cambiar en vivo; el valor imperativo se conserva al cambiar otra opción. `disabled="false"` se lee como false. El elemento expone `value`, `setValue`, `reset`, `next` y `previous`.

## Accesibilidad y lifecycle

Los botones mantienen Tab, Enter y Espacio; cada estado se describe en el nombre accesible. El reset de formulario es cancelable; el control espera al reset nativo y verifica defaultPrevented. Movimiento reducido conserva toda la funcionalidad. destroy es idempotente y libera animaciones, eventos y timers, elimina solo las partes creadas y restaura los atributos del host. Los temas utilizan DM Sans y tokens --mk-*; el CSS de este componente es independiente de los otros estilos.

