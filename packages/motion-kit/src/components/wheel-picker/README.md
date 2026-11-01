# wheel-picker

Selector de rueda con desplazamiento nativo e inercia en táctil, arrastre de ratón, ajuste al centro y navegación por teclado. El valor elegido queda en un input oculto para formularios.

```tsx
import '@yewdiel21/motion-kit/css';
import { WheelPicker } from '@yewdiel21/motion-kit/react';

<WheelPicker label="Duración" name="duration" value={duration} onChange={setDuration}
  items={[{ value: '15', label: '15 min' }, { value: '25', label: '25 min' }, { value: '45', label: '45 min' }]} />
```

En React, `defaultValue` inicializa el estado sin controlarlo; `instanceRef` permite llamar al motor. Los cambios de `items` y `value` se aplican sin sustituir el listbox.

```html
<mk-wheel-picker label="Duración" name="duration" value="25"
  items='[{"value":"15","label":"15 min"},{"value":"25","label":"25 min"},{"value":"45","label":"45 min"}]'>
</mk-wheel-picker>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-wheel-picker']);
</script>
```

También puedes usar `createWheelPicker(root, options)` en vanilla. El CLI copia las fuentes con `npx @yewdiel21/motion-kit add wheel-picker --react --elements`.

Opciones: `items` (strings o `{value,label,disabled?}`), `value`, `name`, `label`, `disabled`, `visibleItems` (impar de 3 a 9; 5 por defecto), `itemHeight` (44…96 px; 44 por defecto), `onInput(value)` durante el desplazamiento y `onChange(value)` al confirmar. Los valores duplicados se omiten y las etiquetas siempre se tratan como texto.

La instancia expone `setValue(value, notify=false)`, `setItems(items, notify=false)`, `value` y `destroy()`. Eventos: `mk:input` y `mk:change` con `{value,item}`. Las actualizaciones por código son silenciosas por defecto.

Flechas arriba/abajo omiten opciones deshabilitadas; Home/End van a los extremos y PageUp/PageDown saltan varias filas. Escribir busca una etiqueta por prefijo. El listbox tiene un solo foco y `aria-activedescendant`, las opciones exponen selección/estado deshabilitado y los cambios confirmados se anuncian. El reset de formulario recupera el valor inicial o una opción válida si cambió la lista. Sin opciones, el valor enviado es vacío.

Las filas se proyectan sobre un cilindro cuyo radio es la mitad del marco: cerca de los bordes se comprimen, se estrechan y se desvanecen como en la rueda de iOS, y las que pasan de 90° se ocultan. `visibleItems` fija la altura del marco en filas planas; con la curvatura se ven una o dos filas más en los bordes. Las opciones deshabilitadas se muestran atenuadas.

El movimiento reducido sustituye el cilindro por una lista plana y elimina los desplazamientos programados suaves. Se usan los tokens de superficie, acento, tipografía y forma del kit; `--mk-wheel-row` y `--mk-wheel-rows` reflejan el tamaño configurado. El componente cancela temporizadores y listeners y restaura el contenedor al destruirse.
