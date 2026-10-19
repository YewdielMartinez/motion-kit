# matcap

Superficie esférica iluminada con matcap y hemisferio.

```ts
import { createMatcap } from '@yewdiel21/motion-kit/gl';
import { useMatcap } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const effect = createMatcap(root);
effect.setProgress(.5);
effect.setAmount(.15);
effect.destroy();
```

Opciones compartidas: `images?: HTMLImageElement[]` (por defecto las dos primeras imágenes de root; una se repite), `progress` 0–1, `amount`, `maxDpr` 1.5. Las imágenes pueden terminar de cargar después de crear la instancia. Recursos del mismo origen o con CORS configurado antes de cargar la imagen. El kit no descarga imágenes. Root debe tener dimensiones; el canvas decorativo cubre su caja y deja el HTML accesible debajo.

Controles: `setProgress(0..1)`, `setAmount(0..100)`, `pause()`, `resume()`, `mode: 'webgl' | 'none'`, `destroy()`. React: `useMatcap(ref, options, deps)`, ref a la instancia. No usa `autoInit`: importar explícitamente desde `/gl` conserva la separación de GPU del paquete principal.

Pausa fuera de pantalla y con pestaña oculta. Movimiento reducido: frame fijo, con controles manuales. Sin WebGL, error de textura o contexto perdido: canvas oculto, HTML original disponible. Contexto restaurado: recompila y vuelve a cargar texturas. Destroy libera texturas, buffer, shaders y programa, desconecta observers y restaura la clase original.

Calcula normales de una esfera analítica y coordenadas UV.495+.5, con iluminación hemisférica y ganancia.15. Una imagen opcional actúa como matcap; sin imagen utiliza iluminación calculada. El progreso gira el material y `amount` regula el brillo. No carga modelos ni refleja una escena.

Desde 0.9.0.
