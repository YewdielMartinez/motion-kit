# glass-switch

Interruptor sobre un `<input type="checkbox" role="switch">` nativo (formularios, `<label>`, Espacio y lectores de pantalla vienen de la plataforma) dibujado como una pista de cristal con un pulgar líquido. Un solo valor, `--mk-glass-switch-p` (0 apagado, 1 encendido), gobierna el dibujo: el sitio del pulgar, el relleno de acento y, con `icons="theme"`, el paso de sol a luna y del día a la noche.

## Movimiento

- **Cambio:** el pulgar se desliza con la curva swatch (`.38,.49,0,1.5`, se pasa un poco) mientras se estira (×1,35 de ancho, ×0,88 de alto en 0,14 s) y se asienta con rebote elástico.
- **Pulsar:** el pulgar se ensancha (×1,3 y ×1,12) y su cuerpo sólido se funde en una lente de cristal que refracta la pista (usa el motor de `liquid-glass`). Con `solid` se queda sólido.
- **Arrastrar:** el pulgar sigue al puntero al instante, con una banda elástica leve más allá de los extremos y un estiramiento según la velocidad. Al soltar decide la posición más un poco de la velocidad. Un toque sin movimiento (menos de 3 px) es un clic.
- **Tema:** con `icons="theme"`, un sol en el pulgar apagado y una luna encendido (giro, escala y fundido con desenfoque), y la pista pasa de día a noche.
- Todo se interrumpe: un nuevo gesto corta el deslizamiento en curso.

## HTML / Astro

```html
<mk-glass-switch class="mk-glass-switch" name="wifi" checked>Wi-Fi</mk-glass-switch>
<mk-glass-switch class="mk-glass-switch" icons="theme" label="Modo oscuro"></mk-glass-switch>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-glass-switch']);
  document.querySelector('mk-glass-switch').addEventListener('mk:change', (e) => console.log(e.detail.checked));
</script>
```

Con un `<input type="checkbox">` escrito dentro (formularios, SSR) se usa ese; si no, el motor crea uno. El texto del elemento es la etiqueta visible y, si ningún `<label>` nombra al input, también su nombre accesible. Cambiar el atributo `checked` mueve el pulgar sin crear otro motor; cambiar otro atributo recrea el motor conservando el estado.

## React

```tsx
<GlassSwitch checked={wifi} onChange={setWifi}>Wi-Fi</GlassSwitch>
<GlassSwitch icons="theme" label="Modo oscuro" defaultChecked />
```

Se renderiza como un `<label>`, así que toda la fila lo activa. Con `checked` es controlado; con `defaultChecked`, no.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `checked` | `checked` | `false` | Estado inicial (en React, `checked` controla y `defaultChecked` inicia). |
| `name` | `name` | — | Nombre del campo en el formulario. |
| `value` | `value` | `on` | Valor enviado cuando está encendido. |
| `label` | `label` | texto del elemento | Nombre accesible si ningún `<label>` lo nombra. |
| `disabled` | `disabled` | `false` | Desactiva el interruptor y su casilla. |
| `required` | `required` | `false` | La casilla es obligatoria en el formulario. |
| `size` | `size` | `md` | `sm` (44 × 26), `md` (56 × 32) o `lg` (72 × 40) px. |
| `icons` | `icons` | `none` | `theme`: sol y luna con pista de día y de noche. |
| `solid` | `solid` | `false` | El pulgar no se convierte en lente al pulsarlo. |
| `duration` | `duration` | `0.5` | Segundos del deslizamiento al cambiar. |
| `onChange(checked)` | — | — | Se llama al cambiar (clic, arrastre, Espacio o `setChecked(…, true)`). |

En React, `instanceRef` expone la instancia.

## Eventos

- `mk:change` (burbujea, `detail: { checked }`): al cambiar con una acción de usuario o con `setChecked(…, true)`.
- El input nativo emite además sus `input` y `change` habituales.

## Métodos

- `setChecked(checked, notify = false)`: fija el estado. Con `notify = true` lanza `input` y `change` en el input (y por tanto `onChange` y `mk:change`); sin él, el pulgar se desliza sin avisar.
- `toggle(notify = true)`: invierte el estado.
- `checked` e `input`: estado actual y el checkbox nativo. En el custom element, `el.checked` también se puede asignar.
- `destroy()`: devuelve el checkbox a su estado original, quita las partes creadas, los estilos y la lente.

## Variables CSS

Configurables: `--mk-glass-switch-w` (56px), `--mk-glass-switch-h` (32px), `--mk-glass-switch-pad` (3px), `--mk-glass-switch-thumb` (26px), `--mk-glass-switch-accent` (`--mk-accent`; pista encendida), `--mk-glass-switch-track`, `--mk-glass-switch-track-hover`, `--mk-glass-switch-thumb-off` (blanco), `--mk-glass-switch-thumb-on` (`--mk-on-accent`), `--mk-glass-switch-rim`, y para el tema `--mk-glass-switch-sun`, `--mk-glass-switch-moon`, `--mk-glass-switch-day`, `--mk-glass-switch-night`.

Las escribe el motor: `--mk-glass-switch-p` (0…1, puede salirse un poco al arrastrar). Derivadas: `--mk-glass-switch-k`, `--mk-glass-switch-body`.

## Accesibilidad

- Es un `input type="checkbox"` con `role="switch"`: Tab enfoca, Espacio alterna, el estado se anuncia como activado o desactivado. La pista y los iconos son `aria-hidden`.
- El nombre viene de un `<label>`, de `aria-label`/`aria-labelledby` del input, de la opción `label` o del texto del elemento.
- Funciona en formularios: envía `name=value` solo cuando está encendido, respeta `required` y el reinicio nativo.
- `disabled` bloquea clic, arrastre y teclado.
- Marcas en el elemento: `data-mk-checked`, `data-mk-pressed`, `data-mk-size`, `data-mk-icons`.
- Movimiento reducido: sin deslizamiento, estiramiento ni levantamiento; el pulgar salta a su sitio y todas las funciones siguen igual.
