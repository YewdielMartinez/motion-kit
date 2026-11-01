# Voice Message Bubble

Burbuja entrante/saliente con autor, hora y estado de entrega. Compone el reproductor real [Waveform Player](../waveform-player/README.md); no graba, no solicita micrófono y no inicia audio automáticamente.

```tsx
import { VoiceMessageBubble } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css/components/waveform-player';
import '@yewdiel21/motion-kit/css/components/voice-message-bubble';

<VoiceMessageBubble src="/mensaje.wav" peaks={[.2, .6, .9, .4]} author="Ana"
  timestamp="10:42" direction="incoming" />
<VoiceMessageBubble src="/respuesta.wav" peaks={peaks} author="Tú"
  timestamp="10:43" direction="outgoing" status="read" />
```

```html
<mk-voice-message-bubble src="/mensaje.wav" peaks="[0.2,0.6,0.9,0.4]"
  author="Ana" timestamp="10:42" direction="incoming"></mk-voice-message-bubble>
<script type="module">
  import { defineVoiceMessageBubble } from '@yewdiel21/motion-kit/elements';
  defineVoiceMessageBubble();
</script>
```

`createVoiceMessageBubble(root, options)` acepta todas las opciones del reproductor y añade `direction` (`incoming` por defecto u `outgoing`), `author`, `timestamp` (texto visible), `dateTime` (fecha legible por máquinas, opcional) y `status` (`sending`, `sent`, `delivered`, `read`, `failed`). El estado de entrega lo controla tu aplicación; no implica envío de mensajes. Autor/hora/estado vacíos se ocultan. El nombre accesible del reproductor incluye el autor, o usa `label` si lo especificas.

La instancia ofrece `play(): Promise<boolean>`, `pause()`, `seek(seconds)`, `update(partialOptions)`, `state`, `audio`, `destroy()`. `VoiceMessageBubble` admite `instanceRef`. `MkVoiceMessageBubbleElement` expone los mismos métodos y actualiza atributos sin recrear el audio. `peaks` y `playback-rates` son JSON; el atributo de fecha es `date-time`. Los cambios de autor, dirección y hora conservan la reproducción. Eventos `mk:audio-*` del reproductor burbujean desde la burbuja.

Necesita **waveform-player.css y voice-message-bubble.css**. El motor también depende de `waveform-player/engine.ts`; copiar la receta debe incluir esa dependencia. Usa los tokens del tema y respeta movimiento reducido a través del reproductor. Los picos se suministran de antemano; no realiza análisis automático de audio. Agrega una transcripción cerca del mensaje para contenido hablado. Los demos usan un sonido sintetizado original local de seis segundos, sin voz humana.

Tipos: `VoiceMessageBubbleOptions`, `VoiceMessageBubbleInstance`, `VoiceMessageStatus`, `VoiceMessageBubbleProps`.
