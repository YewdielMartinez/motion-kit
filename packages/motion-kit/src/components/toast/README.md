# toast

La pila de confirmaciones de Stepbro, arriba de la pantalla y por encima de los diálogos.

- **Pila:** los toasts más viejos asoman 16 px debajo, 5 % más pequeños cada uno, tres visibles; como mucho 5 vivos.
- **Abrir la pila:** al pasar el ratón se despliega (resorte .55, 60 ms entre tarjetas) y los temporizadores se pausan; al salir se recoge tras 150 ms.
- **Entrar:** desde su botón si se pasa `origin` (viaje con resorte 144/14 y patada de 2400 px/s, tamaño 0.32 s `cubic(.8,.3,.5,.8)`, radio 0.7 s, contenido `scale 2 → 1` con blur 8, color 0.4 s tras 0.15 s); si no, baja 12 px desde un blur de 6 px (0.5 s, resorte .58).
- **Letras:** suben una a una (`yPercent 40 → 0`, blur 4, 0.4 s, 20 ms, tras 0.225 s), hasta 64 caracteres.
- **Salir:** sube 24 px hacia un blur de 4 px (0.3 s); deslizar hacia arriba 48 px o la rueda 80 px lo descarta.

Origen: Stepbro `toast-deck`, `toast-morph`, `toast-character-reveal` (kit Money); portado de Kayro.

## HTML / Astro

```html
<mk-toaster></mk-toaster>
<button class="mk-button" id="copiar">Copiar enlace</button>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  import { toast } from '@yewdiel21/motion-kit';
  defineElements(['mk-toaster']);
  const button = document.getElementById('copiar');
  button.addEventListener('click', () => toast('Enlace copiado', { origin: button }));
</script>
```

Sin custom element: `createToaster(document.querySelector('.mk-toaster'))`.

## React

```tsx
<Toaster />
…
<button onClick={(event) => toast('Guardado', { origin: event.currentTarget })}>Guardar</button>
```

`toast` se importa de `@yewdiel21/motion-kit/react` (o del paquete raíz): es el mismo store.

## API

`toast(mensaje, opciones) → id`, `toast.dismiss(id)`, `toast.clear()`.

| Opción | Por defecto | Qué hace |
|---|---|---|
| `origin` | — | Botón del que sale |
| `duration` | `4000` ms | `0`: hasta que se cierre |
| `tone` | `'success'` | `'error'`, `'info'`, `'neutral'` (sin icono) |
| `icon` | `true` | Icono del tono |
| `action` | — | `{ label, onClick }`: botón en el toast (cierra al pulsarlo) |

`createToaster(host, { labels: { dismiss } })`; `<mk-toaster dismiss-label>`; `<Toaster labels>`.

## Variables CSS

`--mk-toast-bg` (surface-4), `--mk-toast-radius` (20px).

## Accesibilidad

El contenedor es `role="status"` con `aria-live="polite"`: los lectores anuncian cada mensaje. El botón de cerrar tiene nombre (`labels.dismiss`). No pongas secretos en el mensaje. Con movimiento reducido aparecen y desaparecen sin animar.
