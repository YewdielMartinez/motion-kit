# scratch-card

Rasca y gana para cupones: el contenido HTML real queda bajo una cubierta metalizada dibujada en canvas con brillo y «Rasca aquí». El puntero rasca con un pincel redondo y el progreso se mide por muestreo. Al pasar el umbral, el resto se disuelve con blur, el cupón entra con `pop` y salta confeti. Mientras está cubierto, el contenido es `inert`; el botón «Revelar» es la vía para teclado y lectores de pantalla, y la revelación se anuncia. Sin canvas 2D, la cubierta es CSS y el botón la retira.

```html
<mk-scratch-card class="mk-scratch-card">
  <div data-mk-scratch-content><strong>OTOÑO25</strong> · 25 % de descuento</div>
</mk-scratch-card>
```

`defineElements()`, `createScratchCard(root, options)` (sin `[data-mk-scratch-content]`, los hijos del root pasan a uno) o `<ScratchCard onReveal={claim}>…</ScratchCard>`.

Opciones: `threshold=0.5`, `brush=22` px, `coverLabel='Rasca aquí'`, `revealLabel='Revelar'`, `revealedLabel='Premio revelado'`, `celebrate=true`, `onProgress(p)`, `onReveal()`. API: `reveal()`, `reset()`, `revealed`, `progress`, `destroy()`. Eventos `mk:progress` `{progress}` y `mk:reveal`. El premio es de la app: el componente sólo lo tapa.

Movimiento reducido: la cubierta desaparece sin blur ni confeti.
