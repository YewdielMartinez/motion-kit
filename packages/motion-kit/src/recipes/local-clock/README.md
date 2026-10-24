# local-clock

La hora de otra zona en vivo, como el «20:48 local time» del contacto de DOVV Studio. Se actualiza justo al cambiar el minuto (o el segundo, con `seconds`). En un `<time>` también mantiene el atributo `datetime`.

## Vanilla / Astro

```html
<p><span class="mk-status__dot"></span> <time data-mk="local-clock" data-mk-time-zone="America/Mexico_City">--:--</time> hora local</p>
```

Con `autoInit()` las opciones van como `data-mk-<opción>`. Sin `autoInit`: `createLocalClock(el, opciones)`, que devuelve `text` y `destroy()`. El contenido inicial (por ejemplo `--:--`) se ve sin JavaScript y vuelve con `destroy()`.

## React

```tsx
const ref = useRef<HTMLTimeElement>(null);
useLocalClock(ref, { timeZone: 'America/Argentina/Buenos_Aires' });
return <time ref={ref}>--:--</time>;
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `timeZone` | la del visitante | Zona IANA |
| `locale` | `'es'` | Idioma del formato |
| `hour12` | `false` | 12 h con a. m./p. m. |
| `seconds` | `false` | Mostrar y actualizar segundos |
| `format` | — | `Intl.DateTimeFormatOptions` completo |

Una zona o un idioma desconocidos usan los del visitante en lugar de fallar. No anuncia cada cambio a lectores de pantalla.
