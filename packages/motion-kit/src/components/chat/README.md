# chat

El chat de Stepbro (PrettyChat): burbujas de cristal sobre el fondo vivo, desvanecido de 64 px abajo, composer de 64 px que crece con el texto.

- **Mensaje nuevo:** la burbuja crece desde el lado de quien habla (`scale .5 → 1`, blur 24 px, 0.7 s curva firma, 60 ms entre burbujas) y sus palabras suben (16 px, blur 6, 0.25 s, 50 ms, `back.out`). La conversación baja al último (0.35 s).
- **Pensando:** `pending()` muestra "Pensando…" solo si la respuesta tarda más de 500 ms (con brillo que barre en 1.1 s). La respuesta se transforma desde ese hueco (Flip 0.7 s, sin escalar el texto) mientras sus palabras suben.
- **Composer:** crece/encoge con el texto (0.18 s, `power2.out`, desde 64 px). Enter envía, Shift+Enter salta de línea.
- **Confirmación:** una barra entra con flow y sus palabras suben (100 ms entre palabras).
- **Grabando:** el botón de micrófono pulsa (1.5 s).

Origen: Stepbro `pretty-chat`, `chat-message-enter`, `chat-pending-to-reply`, `chat-composer-resize`, `chat-confirm` (kit Money).

## HTML / Astro

```html
<div style="height: 520px">
  <mk-chat background mic placeholder="Escribe un mensaje...">
    <div data-mk-message data-mk-role="assistant"><span data-mk-text>Hola, ¿qué hacemos hoy?</span></div>
  </mk-chat>
</div>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-chat']);
  const chat = document.querySelector('mk-chat');
  chat.addEventListener('mk:send', async (event) => {
    chat.add('user', event.detail.text);
    chat.pending();
    const answer = await miApi(event.detail.text);
    chat.reply(answer);
  });
</script>
```

Vacío, `<mk-chat>` construye la lista y el composer; los `[data-mk-message]` hijos pasan a la lista como historial (quietos, salvo `animate-existing`). Con tu propio marcado: `[data-mk-part="messages"]`, `[data-mk-part="composer"]` (un `<form>`), `[data-mk-part="input"]`, `[data-mk-part="send"]`, `[data-mk-part="mic"]`; y `createChat(root, opciones)`.

## React

```tsx
const [messages, setMessages] = useState<{ id: string; role: 'user' | 'assistant'; text: string }[]>([]);
const [pending, setPending] = useState(false);

<div style={{ height: 520 }}>
  <Chat.Root
    onSend={async (text) => {
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'user', text }]);
      setPending(true);
      const answer = await miApi(text);
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'assistant', text: answer }]);
      setPending(false); // en el mismo render que el mensaje: así se transforma desde "Pensando…"
    }}
  >
    <ChatBackground />
    <Chat.Messages pending={pending}>
      {messages.map((m) => (
        <Chat.Message key={m.id} role={m.role}>{m.text}</Chat.Message>
      ))}
    </Chat.Messages>
    <Chat.Composer />
  </Chat.Root>
</div>
```

`useChat()` (dentro de `Chat.Root`) da el motor: `setRecording(on)`, `scrollToLatest()`. `<Chat.Confirm>` anima al montarse.

## API

`createChat(root, { animateExisting, clearOnSend, labels: { thinking }, onSend })` →

| Método | Qué hace |
|---|---|
| `add(role, texto)` | Añade un mensaje de texto (entra solo) |
| `pending()` | "Pensando…" a los 500 ms |
| `reply(el \| texto)` | La respuesta: se transforma desde "Pensando…" o entra normal |
| `confirm(barra)` | Barra de confirmación con flow + palabras |
| `setRecording(on)` | Pulso en `[data-mk-part="mic"]` |
| `scrollToLatest()` | Baja al último mensaje |
| `adopt(el)` | Marca un mensaje como ya animado (para frameworks) |

Cualquier `[data-mk-message]` que entre en la lista (tuyo, de un framework o de `add`) se anima solo. Evento `mk:send` (`detail.text`, cancelable) antes de `onSend`.

Para otros frameworks: `capturePending(placeholder)` antes de cambiar el DOM y `morphPendingToReply(estado, respuesta, lista)` después.

## Variables CSS

`--mk-chat-radius` (40px), `--mk-chat-bubble-radius` (32px), `--mk-chat-user-bg`, `--mk-chat-user-fg`, `--mk-chat-assistant-bg`, `--mk-chat-assistant-fg`.

## Accesibilidad

La lista es `role="log"` con `aria-live="polite"`. El textarea y los botones tienen nombre (placeholder, "Enviar", "Micrófono"). Con movimiento reducido los mensajes aparecen sin animar y el brillo y el pulso se paran.
