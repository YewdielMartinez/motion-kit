# loading-button

Botón que muestra su trabajo. Al pulsarlo (o con `run()`) hace el press de Melon Mind, su texto se desvanece con blur y entra un indicador de carga mientras el botón se desliza a su nuevo ancho (.4 s, curva swing). En éxito pasa al color de éxito con una marca que se dibuja sola (.35 s) y rebota; en error pasa al color de error, se sacude y dibuja una cruz. Tras `resetAfter` vuelve a su texto.

## HTML / Astro

```html
<mk-loading-button>
  <button class="mk-button mk-button--primary">Guardar cambios</button>
</mk-loading-button>
<script>
  const save = document.querySelector('mk-loading-button');
  save.addEventListener('click', () => save.run(() => fetch('/api/guardar', { method: 'POST' })));
</script>
```

El atributo `state` (`idle`, `loading`, `success`, `error`) lo controla desde fuera.

## React

```tsx
<LoadingButton className="mk-button mk-button--primary" action={() => api.save(form)} labels={{ success: 'Guardado' }}>
  Guardar cambios
</LoadingButton>
```

`ref` llega al `<button>` (también callback ref).

Con `action`, la promesa decide el resultado (se resuelve → éxito; se rechaza → error). Sin ella, `state` lo controla.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `action` | — | — | Se ejecuta al pulsar; su promesa recorre los estados. |
| `labels` | `labels` (JSON) | Cargando… / Listo / Error | Textos que se anuncian (y se muestran si no es compacto). |
| `compact` | `compact` | `true` | Solo el icono mientras trabaja; con `false`, icono y texto. |
| `resetAfter` | `reset-after` | `1800` | ms en éxito o error antes de volver; `0` se queda. |
| `onStateChange(state)` | — | — | Cada cambio de estado. |

## API y eventos

`setState(state)`, `run(action?)` (resuelve `true` si salió bien), `state`, `destroy()`. Evento `mk:state-change` con `{ state }`.

## Accesibilidad y estilo

Mientras carga sigue siendo enfocable pero no responde (`aria-disabled`, `aria-busy`), y un estado discreto junto a él dice qué pasó. El botón conserva su propio estilo (`.mk-button` o el tuyo); el componente añade los colores de estado (`--mk-loading-success`, `--mk-error`) en `data-mk-state`. Con movimiento reducido el indicador queda quieto y no hay deslizamientos ni sacudida.
