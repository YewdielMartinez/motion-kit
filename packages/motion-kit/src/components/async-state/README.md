# async-state

Envoltorio de estado asíncrono: junta lo que toda carga necesita (cargando, error con reintento, vacío y contenido) y las cambia con el `asyncstate-fade` de Melonmind: fundido con blur de 300 ms en el que el panel viejo se apaga sobre el nuevo, mientras la altura del envoltorio se desliza hasta la del panel nuevo, sin saltos. Se puede interrumpir en mitad de un cambio: arranca desde lo que hay en pantalla.

- `loading`: el `skeleton` del kit (o tu panel).
- `error`: el `empty-state` del kit con ilustración de error y botón «Reintentar» (o tu panel).
- `empty`: el `empty-state` del kit (o tu panel).
- `ready`: el contenido.

`aria-busy` mientras carga y un único `status` oculto anuncia cada cambio. Con movimiento reducido todo se cambia al instante.

## HTML / Astro

```html
<mk-async-state class="mk-async-state" id="lista" state="loading" skeleton="card" lines="3">
  <ul><!-- el contenido: los hijos sin slot --></ul>
  <!-- opcionales; sin ellos, el kit los construye: -->
  <div slot="loading">…</div>
  <div slot="error">… <button data-mk-retry>Reintentar</button></div>
  <div slot="empty">…</div>
</mk-async-state>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-async-state']);
  const lista = document.querySelector('#lista');
  const resultado = await lista.run(fetchTareas(), { render: pintar, isEmpty: (tareas) => tareas.length === 0 });
</script>
```

Los paneles son hijos directos con `slot="loading|error|empty|ready"` (o `data-mk-state`). Los hijos sin slot son el contenido.

## React

```tsx
const caja = useRef<AsyncStateHandle>(null);
const [tareas, setTareas] = useState<Tarea[]>([]);

<AsyncState ref={caja} skeleton="card" lines={4} onRetry={() => console.log('de nuevo')}>
  <TaskList tareas={tareas} />
</AsyncState>

caja.current?.run(fetchTareas(), { render: setTareas });
```

`loading`, `error` y `empty` aceptan tus propios paneles; la prop `state` lo lleva a mano (`<AsyncState state={estado}>`). `ref` da `state`, `setState`, `run` y `element`. El contenido de React no se desmonta mientras carga: solo se oculta.

## JavaScript

```ts
const caja = createAsyncState(document.querySelector('.mk-async-state'), { skeleton: 'text', minLoading: 300 });
const { ok, value, state } = await caja.run(() => fetchTareas(), { isEmpty: (t) => t.length === 0, render: pintar });
caja.setState('error', { title: 'Sin conexión', description: 'Mira el cable.' });
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `state` | `state` | `'ready'` | `loading`, `error`, `empty` o `ready`. Cambia en vivo. |
| `skeleton` | `skeleton` | `'text'` | Forma del esqueleto integrado: `text`, `avatar`, `image` o `card`. |
| `lines` | `lines` | `3` | Líneas del esqueleto de texto. |
| `animation` | `animation` | `'pulse'` | `pulse`, `shimmer` o `none`. |
| `illustration` | `illustration` | `'inbox'` | Ilustración del vacío integrado (`inbox`, `search`, `folder`, `error`, `success`, `none`). |
| `labels` | `labels` (JSON) | español | `loading`, `errorTitle`, `errorDescription`, `retry`, `emptyTitle`, `emptyDescription` y `ready`. Cambia en vivo. |
| `variant` | `variant` | `'plain'` | `plain` (sin superficie) o `card` (tarjeta tonal). Cambia en vivo. |
| `duration` | `duration` | `0.3` | Segundos del fundido; la altura tarda un tercio más. Cambia en vivo. |
| `blur` | `blur` | `8` | Desenfoque del fundido, en px. |
| `minLoading` | `min-loading` | `0` | ms que `run()` mantiene el estado de carga como mínimo, para que una respuesta rápida no parpadee. Cambia en vivo. |
| `onRetry()` | — | — | Se pulsó «Reintentar» (antes del evento `mk:retry`). |
| `onAction(id, event)` | — | — | Se pulsó una acción del vacío integrado. |
| `onStateChange(state, previous)` | — | — | Cada cambio de estado. |

Los paneles propios y `skeleton`, `lines`, `animation`, `illustration` y `blur` se leen al arrancar (en React, añadir o quitar un panel reconstruye el motor y conserva el estado).

## API y eventos

`setState(state, { title?, description?, illustration?, actions? })`: el detalle sustituye a los textos del error o del vacío integrado. `run(promesa | () => promesa, { isEmpty?, render?, minLoading?, errorDetail? })` pasa por `loading` y acaba en `ready`, `empty` (por defecto, un array vacío, `null` o `undefined`) o `error`; resuelve `{ ok, value?, error?, state }` y nunca rechaza. `render(valor)` se llama justo antes de mostrar el contenido: escribe ahí los datos para que la altura se deslice hasta ellos. Si llega un `run` o un `setState` más nuevo, el viejo ya no cambia nada. `setLabels`, `setVariant`, `setDuration`, `setMinLoading`, `destroy()`.

Eventos: `mk:state-change` con `{ state, previous }`, `mk:retry` (cancelable) y `mk:action` con `{ id }`. «Reintentar» (el botón integrado o cualquier `[data-mk-retry]` de tu panel de error) vuelve a ejecutar el último `run(() => …)`; con `preventDefault()` en `mk:retry` lo haces tú.

## Personalización

Cada variable se lee en el punto de uso con el valor de hoy como respaldo.

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-async-state-min-height` | `0` | Alto mínimo del envoltorio (evita que colapse mientras carga). |
| `--mk-async-state-padding` | `0` (`card` 1.25rem) | Relleno del envoltorio. |
| `--mk-async-state-radius` | `0` (`card` 24px) | Radio. |
| `--mk-async-state-bg` | `transparent` (`card` `var(--mk-surface-1)`) | Fondo. |
| `--mk-async-state-border` | `transparent` (`card` `var(--mk-outline-soft)`) | Borde interior de 1 px. |
| `--mk-async-state-shadow` | borde interior | `box-shadow` completo (sustituye al borde). |
| `--mk-async-state-color` | `inherit` | Color del texto. |

El esqueleto y el vacío integrados se recolorean con sus propias variables (`--mk-skeleton-*`, `--mk-empty-*`).

## Accesibilidad

`aria-busy="true"` en el root mientras carga y un `role="status"` oculto que anuncia cada estado (el primero no se anuncia). El panel que se apaga queda `inert`; los paneles inactivos están `hidden`. Con movimiento reducido el cambio es inmediato, sin fundido ni deslizamiento.
