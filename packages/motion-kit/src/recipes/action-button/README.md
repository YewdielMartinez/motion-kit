# action-button

Botones con sombra firme inspirados en Don't Look Up y etiquetas en máscara inspiradas en la ficha A24. La investigación está en `research/2026-10-23-references/cinematic-buttons.md`.

## HTML / Astro

```html
<button class="mk-action-button" data-mk="action-button" data-mk-variant="primary">Empezar</button>
<button class="mk-action-button" data-mk="action-button" data-mk-variant="film">
  <span data-mk-action-label>Ver trailer ↗</span>
</button>
```

```ts
const button = createActionButton(element, {
  variant: 'icon', toggle: true,
  onPressedChange: value => console.log(value),
});
button.setPressed(true);
button.destroy();
```

React: `useActionButton(ref, options, deps?)`. Conserva botones/enlaces semánticos escritos por el consumidor; la receta no ejecuta navegación ni reproduce sonidos. Variantes: `primary`, `secondary`, `icon`, `stepper`, `film`. Las variantes también pueden usarse sólo con CSS mediante `data-mk-action-variant`; `film` necesita el motor para duplicar su etiqueta marcada.

## Movimiento / accesibilidad

Press 130ms ease-out, color150ms ease. Hover baja3px y reduce sombra; active5×6px. Film usa clip.4s/translate.35s/scale.3s y copia retrasada75ms. Es una adaptación reusable; no reproduce todos los overrides particulares del juego original ni su lógica económica.

`toggle` es opt-in y usa `aria-pressed`; controles disabled y `aria-disabled` no cambian el estado. Un icono necesita `aria-label`. La copia rolling tiene `aria-hidden`, el nodo original se conserva. Focus visible explícito. Reduced-motion elimina las transiciones y la duplicación visual; los gestos de botón siguen indicando estado. `destroy()` restaura nodos/atributos y retira listeners.

Tokens: `--mk-action-ink`, `--mk-action-paper`, `--mk-action-lift`, `--mk-action-tilt`, `--mk-action-focus`, `--mk-film-font`.
