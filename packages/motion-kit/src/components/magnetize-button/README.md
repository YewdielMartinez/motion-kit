# Magnetize button

Partículas discretas reposan alrededor de un botón tonal. Hover o foco las atrae hacia el perímetro; al salir se separan y vuelven a reposar. Es un efecto de atracción de partículas, con el botón estable. Las transiciones usan `EASE.swatch` y se pueden interrumpir. No usa RAF ni un ticker propio en reposo.

```ts
import { createMagnetizeButton } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/magnetize-button';
const magnet = createMagnetizeButton(document.querySelector('#gather'), {
  onAction: () => groupSelectedIdeas(),
});
// magnet.attract(); magnet.release(); magnet.destroy();
```

`MagnetizeButtonOptions`: `label` (Reunir ideas, solo si falta contenido), `count` (14, limitado a 4–24), `reach` (42px, limitado a 16–90), `onAction`. `MagnetizeButtonInstance`: `attract()`, `release()`, `attracted`, `destroy()`. Emite `mk:action` en clic nativo, incluido teclado y tacto. El factory acepta un botón, un host con botón o crea uno si falta. Su `type` predeterminado es `button`.

```tsx
<MagnetizeButton label="Reunir ideas" onAction={groupSelectedIdeas} instanceRef={magnetRef} />
```

`MagnetizeButtonProps` añade atributos nativos e `instanceRef`. El motor posee los hijos; se usa `label` y se filtran `children`/`dangerouslySetInnerHTML` en ejecución.

```html
<mk-magnetize-button count="14" reach="42"><button type="button">Reunir ideas</button></mk-magnetize-button>
```

`defineMagnetizeButton()` registra `MkMagnetizeButtonElement`; atributos `label`, `count`, `reach`. Teclado muestra la misma atracción y un anillo de foco. Movimiento reducido o disabled oculta partículas; la acción sigue siendo nativa. Reserva hasta `reach` de aire alrededor del botón para ver el efecto. `destroy()` desconecta observers, media listeners, eventos y animaciones, retira partículas y restaura nodos y estilos originales.
