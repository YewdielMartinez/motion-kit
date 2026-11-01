# Particle button

Botón tonal con una explosión breve de puntos al activarlo. Reutiliza `press` y `burst` del kit; las partículas salen desde el botón y desaparecen. Mantiene una sola explosión durante activaciones rápidas, con un máximo de 32 puntos. No hay efectos en reposo.

```ts
import { createParticleButton } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/particle-button';
const effect = createParticleButton(document.querySelector('#done'), {
  onAction: () => completeLocalStep(),
});
// effect.burst(); effect.destroy();
```

`ParticleButtonOptions`: `label` (Celebrar, solo si el botón no tiene contenido propio), `count` (9 pares, limitado a 3–16), `distance` (52px, limitado a 12–100), `onAction`. `ParticleButtonInstance`: `burst()`, `destroy()`. Emite `mk:action` en una activación. El factory admite un botón o un host con botón; si falta, crea un botón nativo. Conserva el `type` proporcionado; por defecto es `button`. Respeta `disabled`/`aria-disabled`; el motor no ejecuta operaciones de red ni altera formularios.

```tsx
<ParticleButton label="Completar un paso" onAction={completeLocalStep} />
```

`ParticleButtonProps` añade atributos de botón e `instanceRef`. El contenido se proporciona con `label`: los hijos y `dangerouslySetInnerHTML` se filtran porque el motor administra el DOM. Un cambio de `instanceRef` limpia el anterior.

```html
<mk-particle-button label="Celebrar"></mk-particle-button>
```

`defineParticleButton()` registra `MkParticleButtonElement`; atributos `label`, `count`, `distance`. También acepta un botón escrito a mano como hijo y restaura su contenido al destruirse. Movimiento reducido mantiene la acción y suprime la explosión y la pulsación. `destroy()` elimina partículas, animaciones, eventos y los nodos creados, y restaura estilos originales.
