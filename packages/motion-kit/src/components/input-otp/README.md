# input-otp

Código numérico con un único input nativo y huecos decorativos ("code slots"). Cada cifra cae a su hueco sobre un relleno con resorte, las que se borran se drenan, y el error o el éxito se ven en la propia fila. Conserva edición, selección, pegado, ceros iniciales, `autocomplete=one-time-code` (SMS), reset de formulario y lector de pantalla: el control real es siempre el input.

```html
<mk-input-otp class="mk-input-otp" length="6">
  <span data-mk-otp-slots aria-hidden="true"></span>
  <input data-mk-otp-input type="text" name="code" />
</mk-input-otp>
```

`defineElements()`, `createInputOtp(root, options)` o `<InputOtp length={6} value={code} status={status} onChange={setCode} onComplete={verify} />`.

## Opciones

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `length` | `6` | Número de huecos (1…16). |
| `value` | | Código. Desde fuera (`setValue`, prop o atributo) las cifras caen con la cascada y las que sobran se drenan. |
| `defaultValue` | `''` | Código inicial sin controlar; se pinta ya asentado. |
| `status` | `'idle'` | `idle`, `error` o `success` (ver Estados). Al crear no anima. |
| `mask` | `false` | Un punto en lugar de cada cifra. |
| `caret` | `true` | Caret parpadeante en el hueco activo vacío. |
| `disabled` | `false` | Atenúa la fila e ignora la entrada. |
| `autoFocus` | `false` | Enfoca el input al crear. |
| `ariaLabel` | `'Código de un solo uso'` | Nombre accesible si el input no tiene uno. En React también vale `label`; en `<mk-input-otp>`, el atributo `label`. |
| `accentColor` | `--mk-accent` | Relleno de la cifra, anillo activo y mancha de éxito. |
| `inkColor` | `--mk-text` | Caret y tinte del hueco activo. |
| `slotColor` | `--mk-surface-4` | Superficie del hueco vacío. |
| `digitColor` | `--mk-on-accent` | Cifra sobre el relleno. |
| `dangerColor` | `--mk-error` | Anillo y relleno durante el error. |
| `slotSize` | `44` | Ancho del hueco en px; el alto y la cifra lo siguen. |
| `gap` | `8` | Separación en px. |
| `radius` | `12` | Radio en px, limitado a la mitad del hueco. |
| `bounce` | `0.2` | Rebote del resorte, 0…0.9 (0 = amortiguamiento crítico). |
| `settle` | `0.3` | Segundos que tarda una cifra en asentarse o drenarse. |
| `rise` | `8` | Píxeles que sube una cifra (0 = solo fundido). |
| `cascade` | `20` | Milisegundos entre huecos cuando varias cifras entran o se drenan a la vez. |
| `onChange(code)` | | Cada edición, incluido el vaciado al final de un rechazo. Escribir el mismo valor no lo repite. |
| `onComplete(code)` | | Una vez, al llenarse el último hueco. |
| `onStatusChange(status)` | | Cada cambio de estado, también la vuelta sola a `idle`. |

React añade `name`, `required`, `invalid` (`aria-invalid`: todos los huecos con el anillo de peligro) y `label`. API: `setValue(text, notify=true)`, `setStatus(status)`, `focus()`, `value`, `status`, `destroy()`. Eventos `mk:change {value, complete}`, `mk:complete {value}` y `mk:status {status}`. Limpia todo lo que no sea una cifra ASCII y limita la longitud. No envía ni valida códigos contra un servidor.

## Estados

- **Cifra**: el relleno sube `rise` px con un resorte hecho de `bounce` y `settle`. Pegar o autocompletar reparte las cifras con `cascade`. Una letra hace temblar el hueco y no entra.
- **Borrar**: el nivel del relleno baja; escribir encima lo vuelve a subir desde donde esté.
- **`error`**: los rellenos toman `dangerColor`, la fila tiembla y los huecos se drenan del último al primero. El input queda vacío desde el primer instante, así que se puede reescribir sin esperar: la cifra nueva interrumpe el drenaje de su hueco. Al terminar llama a `onChange('')` y **vuelve sola a `idle`**, con `onStatusChange('idle')`.
- **`success`**: los rellenos se funden en una sola mancha y el input queda `readonly`. `setStatus('idle')` los separa y lo desbloquea.

En React, si controlas `status`, vuelve a `'idle'` dentro de `onChange`; así el siguiente `'error'` es un cambio de prop. `<mk-input-otp>` escribe `status="idle"` por sí mismo tras un rechazo. `value` y `status` se aplican sin recrear el motor; los demás atributos lo recrean y conservan el código (un `value` explícito tiene precedencia).

## CSS y accesibilidad

Variables `--mk-otp-size`, `--mk-otp-gap`, `--mk-otp-radius`, `--mk-otp-accent`, `--mk-otp-ink`, `--mk-otp-slot`, `--mk-otp-digit` y `--mk-otp-danger`; las de color caen a los tokens del tema, en claro y oscuro.

Los huecos llevan `aria-hidden`: el lector de pantalla solo ve el input. Durante un rechazo el input lleva `aria-invalid="true"`; anuncia el resultado en una región viva de tu app. Teclado, tacto y selección son los nativos, y Ctrl+A marca todos los huecos.

Con movimiento reducido todos los estados son instantáneos: el rechazo vacía el código al momento y deja el anillo de peligro hasta la siguiente cifra, y el caret no parpadea. El reset nativo del formulario sincroniza el control sin emitir callbacks. Al destruir restaura el input, los nodos previos y las variables escritas, y libera tweens, eventos y temporizadores.
