# credit-card

Tarjeta de crédito que se rellena mientras escribes y gira en 3D al llegar al CVC. Los campos son nativos (`autocomplete` cc-number, cc-name, cc-exp y cc-csc); la tarjeta es decorativa (`aria-hidden`).

```html
<form>
  <mk-credit-card class="mk-credit-card"></mk-credit-card>
  <button class="mk-button">Pagar</button>
</form>
```

`defineElements()`, `createCreditCard(root, options)` o `<CreditCard onComplete={…} />`. Con `input[data-mk-card-field="number|name|expiry|cvc"]` propios se usan esos; si faltan, el motor los crea.

Microinteracciones (GSAP): cada carácter nuevo entra en su hueco rodando desde abajo con blur; un marco se desliza hasta la parte de la tarjeta que se edita; la marca aparece con `pop`; enfocar el CVC gira la tarjeta 180° (0.8 s, curva swing de Melonmind) y salir la devuelve; un puntero fino la inclina un poco; un dato inválido hace temblar campo y tarjeta.

Opciones: `labels` (textos de campos y errores), `names` (nombres de formulario), `tilt=true`, `onChange({brand, complete, valid})`, `onComplete()`. API: `values` (`{number, name, expiry, cvc}`), `brand`, `valid`, `focus(field)`, `flip(back?)`, `destroy()`. Eventos `mk:change` y `mk:complete`, sin datos de la tarjeta.

Validación de formato: marca por prefijo (Visa, Mastercard, Amex, Discover; la marca se muestra como texto, sin logotipos), agrupación 4-4-4-4 o 4-6-5, Luhn, caducidad MM/AA no vencida y longitud del CVC (4 en Amex). Utilidades puras: `detectBrand`, `formatNumber`, `luhn`, `parseExpiry`, `cvcLength`. No procesa pagos ni guarda datos.

Variables: `--mk-card-width` (22rem), `--mk-card-bg`, `--mk-card-text`, `--mk-card-radius`. Movimiento reducido: los cambios y el giro son instantáneos.
