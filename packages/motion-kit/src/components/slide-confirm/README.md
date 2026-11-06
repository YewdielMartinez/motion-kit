# slide-confirm

Control «desliza para confirmar»: una pista en píldora con un pulgar redondo y una etiqueta centrada con brillo. Sirve para acciones que no deben dispararse por un toque accidental (pagar, borrar, enviar). Admite promesas: mientras se resuelven muestra carga, y el resultado se ve como éxito o error.

## Movimiento

- **Arrastre:** el pulgar sigue al puntero 1:1 (con goma antes del inicio y un poco más allá del final), una estela tonal lo acompaña y la etiqueta se desenfoca al alejarse. Al agarrarlo se encoge a 0,92.
- **Suelta antes del umbral (`threshold`):** vuelve al inicio con la curva swatch (`.38,.49,0,1.5`). Pasado el umbral, el control se arma (`data-mk-armed`) y al soltar se acopla al final (0,32 s) y confirma.
- **Carga:** con una promesa, el pulgar muestra un spinner y la etiqueta cambia con un desenfoque corto a `loadingLabel`.
- **Éxito:** el color de éxito barre la pista (curva wipe `.38,.49,0,1`), la marca se dibuja sola, el pulgar da una pulsación y salen partículas (`burst`).
- **Error:** tinte de peligro, sacudida de la pista y `errorLabel`; tras `errorDuration` vuelve al inicio.
- **Toque en la pista:** el pulgar se inclina hacia delante y vuelve, indicando el gesto.
- Todo se interrumpe: un nuevo gesto o `reset()` corta la animación en curso.

Estados en `data-mk-state`: `idle`, `dragging`, `loading`, `success`, `error`.

## HTML / Astro

```html
<mk-slide-confirm class="mk-slide-confirm" label="Desliza para pagar" success-label="Pagado" reset-after="3200"></mk-slide-confirm>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-slide-confirm']);
  const el = document.querySelector('mk-slide-confirm');
  el.onConfirm = () => fetch('/api/pagar', { method: 'POST' }); // una promesa rechazada es un error
</script>
```

El texto del elemento, si lo hay, es la etiqueta por defecto y se restaura al destruir.

## React

```tsx
<SlideConfirm label="Desliza para pagar" onConfirm={() => pay(order)} onStateChange={setState} resetAfter={3200} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `label` | `label` | texto del elemento, si no «Desliza para pagar» | Texto de la pista y nombre accesible del pulgar. |
| `loadingLabel` | `loading-label` | `Procesando…` | Texto mientras la promesa está pendiente. |
| `successLabel` | `success-label` | `Pagado` | Texto al confirmarse. |
| `errorLabel` | `error-label` | `Pago rechazado` | Texto si hay error. |
| `threshold` | `threshold` | `0.9` | Progreso (0,05–1) a partir del cual soltar confirma. |
| `onConfirm` | propiedad `el.onConfirm` | — | Se llama al confirmar; una promesa mantiene la carga (rechazada = error). |
| `resetAfter` | `reset-after` | `0` | Ms tras el éxito para volver al inicio; `0` lo deja confirmado. |
| `errorDuration` | `error-duration` | `1800` | Ms que se muestra el error antes de volver al inicio. |
| `burst` | `burst` | `true` | Partículas al confirmar. |
| `disabled` | `disabled` | `false` | Atenúa e ignora arrastre y teclado. |
| `name` | `name` | — | Crea un input oculto que envía `confirmed` tras el éxito. |
| `hint` | `hint` | «Arrastra el control hasta el final, o pulsa Intro, para confirmar.» | Descripción oculta del gesto. |
| `height` | `height` | `60px` | Alto de la pista (número = px); el pulgar se ajusta. |
| `trackColor` | `track-color` | `--mk-surface-4` | Color de la pista. |
| `fillColor` | `fill-color` | texto al 14 % sobre la pista | Estela tras el pulgar. |
| `thumbColor` | `thumb-color` | `--mk-text` | Color del pulgar. |
| `iconColor` | `icon-color` | `--mk-bg` | Color de la flecha y el spinner. |
| `successColor` | `success-color` | `--mk-accent` | Barrido de éxito. |
| `errorColor` | `error-color` | `--mk-error` | Tinte de error. |
| `onStateChange(state)` | — | — | Cada cambio de estado. |

En React, `instanceRef` expone la instancia.

## Eventos

- `mk:confirm`: al confirmar; `detail.waitUntil(promise)` mantiene la carga hasta que se resuelva (rechazada = error).
- `mk:success`: al terminar con éxito.
- `mk:error` (`{ reason }`): al fallar.
- `mk:reset`: al volver al inicio desde éxito, error o carga.

## Métodos

- `confirm()`: confirma como si se arrastrara hasta el final (el pulgar cruza la pista).
- `reset()`: vuelve al inicio y descarta el resultado de una confirmación pendiente.
- `state`: estado actual.
- `destroy()`: cancela animaciones, temporizadores y resultados pendientes, y devuelve el contenido original.

## Variables CSS

Configurables: `--mk-slide-height` (60px), `--mk-slide-inset` (6px), `--mk-slide-thumb-size`, `--mk-slide-track` (`--mk-surface-4`), `--mk-slide-fill`, `--mk-slide-thumb` (`--mk-text`), `--mk-slide-icon` (`--mk-bg`), `--mk-slide-label` (`--mk-muted`), `--mk-slide-shine` (`--mk-text`), `--mk-slide-success` (`--mk-accent`), `--mk-slide-on-success`, `--mk-slide-error` (`--mk-error`), `--mk-slide-on-error`, `--mk-slide-error-soft`, `--mk-slide-on-error-soft`.

Las escribe el motor: `--mk-slide-p` (progreso 0…1). Derivadas: `--mk-slide-at`, `--mk-slide-travel`.

## Accesibilidad

- El pulgar es un `role="slider"` enfocable con `aria-valuemin/max/now` (0–100), `aria-valuetext` y `aria-describedby` hacia la pista oculta del gesto; en carga y éxito lleva `aria-readonly`.
- Teclado: flechas avanzan o retroceden en cuartos, Re Pág y Av Pág en mitades, **Fin**, **Intro** y **Espacio** confirman (el pulgar cruza la pista), **Inicio** y **Escape** lo devuelven. Llegar al final con las flechas también confirma. El anillo de foco solo aparece con teclado.
- Una región `role="status"` (`aria-live="polite"`) anuncia carga, éxito y error.
- Con `disabled` el pulgar sale del orden de tabulación y lleva `aria-disabled`.
- Movimiento reducido: el pulgar salta sin deslizamientos, sin sacudida, partículas ni inclinación; todas las funciones siguen igual.
