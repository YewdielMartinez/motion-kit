# save-status

Indicador de autoguardado para editores y formularios: un icono de nube y una línea de texto dicen en qué punto va el trabajo. Cinco estados:

| Estado | Texto por defecto | Qué se ve |
|---|---|---|
| `idle` | (ninguno) | La nube en gris, sin texto. |
| `dirty` | Cambios sin guardar | Un punto dentro de la nube. |
| `saving` | Guardando… | El icono pulsa en el color primario: opacidad .4 → 1 → .4 y escala 1.1, en bucle de 1 s (la carga de Melonmind). |
| `saved` | Guardado · hace 5 s | El check se dibuja, el icono entra con un pop y un anillo se hincha y se desvanece (`ringPulse`). El tiempo avanza solo y sus cifras ruedan (`rollDigits`). |
| `error` | No se pudo guardar | La píldora tiembla (`shake`), se tiñe de error y un botón «Reintentar» entra con blur. |

El texto no salta: la línea nueva aparece con un fundido con blur sobre la anterior mientras el cuerpo se desliza a su nuevo ancho. Todo se puede interrumpir. El root es un `status` con `aria-live="polite"`; el tiempo va oculto a los lectores (si no, anunciaría cada segundo) y la fecha completa queda en el `title`.

## HTML / Astro

```html
<mk-save-status class="mk-save-status" state="saved" size="md" variant="pill"></mk-save-status>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-save-status']);
  const status = document.querySelector('mk-save-status');
  editor.addEventListener('input', () => status.schedule(() => guardar(editor.value)));
  status.addEventListener('mk:retry', () => console.log('reintentando'));
</script>
```

`schedule(fn)` marca «sin guardar» al instante y llama a `fn` cuando pasan 800 ms sin otro cambio; mientras guarda muestra «Guardando…» y al terminar «Guardado» (o el error). `fn` debe devolver una promesa.

## React

```tsx
const status = useRef<SaveStatusHandle>(null);

<textarea onChange={(event) => status.current?.schedule(() => guardar(event.target.value))} />
<SaveStatus ref={status} size="sm" labels={{ saved: 'Guardado en la nube' }} />
```

También se puede llevar a mano con la prop `state`: `<SaveStatus state={guardando ? 'saving' : 'saved'} onRetry={guardar} />`. El `ref` da `setState`, `track`, `schedule`, `flush`, `cancel`, `state`, `pending` y `element`.

## JavaScript

```ts
const status = createSaveStatus(document.querySelector('.mk-save-status'), { delay: 800 });
await status.track(fetch('/api/nota', { method: 'PUT', body })); // saving → saved | error
status.schedule(() => guardar(valor));                            // debounce
await status.flush();                                             // guardar ya lo que espera
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `state` | `state` | `'idle'` | `idle`, `dirty`, `saving`, `saved` o `error`. En el elemento y en React cambia en vivo. |
| `size` | `size` | `'md'` | `sm`, `md` o `lg`. Cambia en vivo. |
| `variant` | `variant` | `'pill'` | `pill` (superficie tonal) o `plain` (sin fondo). Cambia en vivo. |
| `labels` | `labels` (JSON) | español | `idle`, `dirty`, `saving`, `saved`, `error`, `retry` y `now` (el tiempo recién guardado). Cambia en vivo. |
| `savedAt` | `saved-at` | ahora | Cuándo se guardó por última vez (fecha, ISO o marca de tiempo), para empezar en `saved`. |
| `showTime` | `show-time` | `true` | Muestra el tiempo transcurrido tras «Guardado». Cambia en vivo. |
| `locale` | `locale` | `'es'` | Idioma del tiempo relativo («hace 5 s», «hace 3 min»). Cambia en vivo. |
| `minSaving` | `min-saving` | `400` | ms mínimos que se ve «Guardando…», para que un guardado rápido no parpadee. `0` lo desactiva. Cambia en vivo. |
| `delay` | `delay` | `800` | ms de espera de `schedule()` desde el último cambio. Cambia en vivo. |
| `onRetry()` | — | — | Se pulsó «Reintentar» (antes del evento `mk:retry`). |
| `onStateChange(state, previous)` | — | — | Cada cambio de estado. |

## API y eventos

`setState(state, { at?, message? })`, `track(promesa | () => promesa)` (resuelve `true` si salió bien, nunca rechaza), `schedule(fn, delay?)`, `flush()`, `cancel()`, `setSize`, `setVariant`, `setLabels`, `setShowTime`, `setLocale`, `destroy()`; propiedades `state` y `pending`.

Eventos: `mk:state-change` con `{ state, previous }` y `mk:retry` (cancelable). Por defecto, «Reintentar» vuelve a ejecutar el último `schedule(fn)` o `track(() => …)`; con `preventDefault()` en `mk:retry` (o si pasaste una promesa suelta) lo haces tú.

Si llega un cambio mientras se guarda, el estado vuelve a «sin guardar» y el guardado viejo no lo pisa; solo el más reciente decide. `destroy()` cancela el guardado pendiente sin ejecutarlo.

## Personalización

Cada variable se lee en el punto de uso con el valor de hoy como respaldo: sirve puesta en el componente, en un ancestro o en `:root`.

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-save-status-height` | `2rem` (`sm` 1.625rem, `lg` 2.5rem) | Alto de la píldora. |
| `--mk-save-status-padding-x` | `0.625rem` (`plain` 0.25rem) | Relleno lateral. |
| `--mk-save-status-gap` | `0.5rem` | Espacio entre icono, texto, tiempo y botón. |
| `--mk-save-status-radius` | `999px` | Radio de la píldora y del botón. |
| `--mk-save-status-bg` | `var(--mk-surface-3)` (`plain` transparente) | Fondo. |
| `--mk-save-status-border` | `transparent` | Borde interior de 1 px. |
| `--mk-save-status-shadow` | borde interior | `box-shadow` completo (sustituye al borde). |
| `--mk-save-status-color` | `var(--mk-text)` | Color del texto. |
| `--mk-save-status-time-color` | `var(--mk-muted)` | Color del tiempo. |
| `--mk-save-status-font-size` | `0.8125rem` (`sm` 0.75rem, `lg` 0.9375rem) | Tamaño del texto. |
| `--mk-save-status-font-weight` | `500` | Grosor del texto. |
| `--mk-save-status-icon-size` | `1.125rem` | Tamaño del icono. |
| `--mk-save-status-idle-color` | `var(--mk-muted)` | Color del icono en reposo. |
| `--mk-save-status-dirty-color` | `var(--mk-text)` | Color del icono sin guardar. |
| `--mk-save-status-saving-color` | `var(--mk-accent)` | Color del icono mientras guarda. |
| `--mk-save-status-saved-color` | `#1f9d5b` | Color del icono guardado (el verde de `loading-button`). |
| `--mk-save-status-ring` | el verde al 40 % | Color del anillo al guardar. |
| `--mk-save-status-error-color` | `var(--mk-error)` | Color del icono y del texto en error. |
| `--mk-save-status-error-bg` | `var(--mk-error)` al 12 % sobre el fondo | Fondo en error. |
| `--mk-save-status-retry-bg` / `--mk-save-status-retry-color` | `var(--mk-error)` / `var(--mk-on-error)` | Botón «Reintentar». |
| `--mk-save-status-duration` | `0.3s` | Transiciones de color y de glifo. |

## Accesibilidad

Root con `role="status"` y `aria-live="polite"`. El botón «Reintentar» es un `<button>` normal (teclado y foco visible). Con movimiento reducido se mantienen todos los estados y el reloj del tiempo, sin pulso, temblor, anillo ni deslizamiento.
