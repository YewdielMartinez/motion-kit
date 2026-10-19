# shader-blur

Desenfoque direccional de siete muestras por shader (Siena).

```ts
import { createShaderBlur } from '@yewdiel21/motion-kit/gl';
import { useShaderBlur } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const effect = createShaderBlur(root);
effect.setProgress(.5);
effect.setAmount(5);
effect.destroy();
```

Opciones compartidas: `images?: HTMLImageElement[]` (por defecto las dos primeras imágenes de root; una se repite), `progress` 0–1, `amount`, `maxDpr` 1.5. Las imágenes pueden terminar de cargar después de crear la instancia. Recursos del mismo origen o con CORS configurado antes de cargar la imagen. El kit no descarga imágenes. Root debe tener dimensiones; el canvas decorativo cubre su caja y deja el HTML accesible debajo.

Controles: `setProgress(0..1)`, `setAmount(0..100)`, `pause()`, `resume()`, `mode: 'webgl' | 'none'`, `destroy()`. React: `useShaderBlur(ref, options, deps)`, ref a la instancia. No usa `autoInit`: importar explícitamente desde `/gl` conserva la separación de GPU del paquete principal.

Pausa fuera de pantalla y con pestaña oculta. Movimiento reducido: frame fijo, con controles manuales. Sin WebGL, error de textura o contexto perdido: canvas oculto, HTML original disponible. Contexto restaurado: recompila y vuelve a cargar texturas. Destroy libera texturas, buffer, shaders y programa, desconecta observers y restaura la clase original.

Siena `siena.webgl.work`: siete muestras, pesos .19648255/.29690696/.09447040/.01038136 y offsets 1.41176471/3.29411765/5.17647059. Amount 5 en píxeles de la imagen; progreso rota la dirección de horizontal a vertical. Amount 0 conserva la imagen.

Desde 0.9.0. Fuentes de parámetros: `REA - Dousan OFFFICE Siena/`. Shaders originales, sin redistribuir código ni assets de terceros.
