# credit-card

Tarjeta de crédito que se rellena mientras escribes, identifica la marca y gira en 3D al llegar al CVC. Los campos son nativos (`autocomplete` cc-number, cc-name, cc-exp y cc-csc); la tarjeta es decorativa (`aria-hidden`).

```html
<form>
  <mk-credit-card class="mk-credit-card"></mk-credit-card>
  <button class="mk-button">Pagar</button>
</form>
```

`defineElements()`, `createCreditCard(root, options)` o `<CreditCard onComplete={…} />`. Con `input[data-mk-card-field="number|name|expiry|cvc"]` propios se usan esos; si faltan, el motor los crea.

Microinteracciones (GSAP): cada carácter nuevo entra en su hueco rodando desde abajo con blur; un marco se desliza hasta la parte de la tarjeta que se edita; enfocar el CVC gira la tarjeta 180° (0.8 s, curva swing de Melonmind) y salir la devuelve; un puntero fino la inclina un poco; un dato inválido hace temblar campo y tarjeta.

**Morph de marca**: al detectar la marca, su logo entra con `pop` en la esquina de la tarjeta y como insignia dentro del campo del número, y una ola de color (`clip-path`) nace en esa esquina y cubre la tarjeta con el degradado de la marca. Anverso y reverso cambian a la vez, así que girar a media ola no descuadra nada. Si la marca cambia, la ola nueva se apila sobre la anterior; al vaciar el número, la ola se recoge hasta la tarjeta neutra. Escribir o borrar a media ola la interrumpe sin saltos. Los logos son marcas sencillas en SVG propio (`brand-marks.ts`), solo para identificar. La insignia aparece en los campos que crea el motor y en los propios cuyo padre lleva `data-mk-card-label` y es rejilla.

Opciones: `labels` (textos de campos y errores), `names` (nombres de formulario), `tilt=true`, `morph=true` (apagado, la marca cambia al instante), `waveDuration=0.75` (segundos), `onChange({brand, complete, valid})`, `onComplete()`. React añade `cardWidth`, `radius`, `textColor` e `instanceRef`. API: `values` (`{number, name, expiry, cvc}`), `brand`, `valid`, `focus(field)`, `setValues(values, animate=true)` (escribe campos desde código, con formato y animación como al teclear), `flip(back?)`, `destroy()`. Eventos `mk:change` y `mk:complete`, sin datos de la tarjeta. `<mk-credit-card>` acepta `tilt`, `morph` (`"false"` los apaga), `wave-duration`, `labels` y `names` (JSON); cambiarlos recrea el motor y conserva lo escrito.

Validación de formato: marca por prefijo (Visa, Mastercard, Amex, Discover), agrupación 4-4-4-4 o 4-6-5, Luhn, caducidad MM/AA no vencida y longitud del CVC (4 en Amex). Utilidades puras: `detectBrand`, `formatNumber`, `luhn`, `parseExpiry`, `cvcLength`. No procesa pagos ni guarda datos.

Variables: `--mk-card-width` (22rem), `--mk-card-bg` (tarjeta neutra), `--mk-card-text`, `--mk-card-radius` y los degradados `--mk-card-visa`, `--mk-card-mastercard`, `--mk-card-amex`, `--mk-card-discover`. La tarjeta es oscura en todos los temas. Movimiento reducido: la marca, los cambios y el giro son instantáneos.
