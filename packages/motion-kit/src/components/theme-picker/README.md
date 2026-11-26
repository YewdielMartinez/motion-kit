# theme-picker

Las bolas de color del selector de tema. Entran escalonadas (desde 50 %, blur 4 px, 10 ms entre bolas); al pasar el ratón la bola se redondea a 32 px y se satura, y la elegida queda como cuadrado redondeado de 16 px (0.5 s, `cubic-bezier(.38,.49,0,1.5)`), con dos luces difuminadas que se mueven dentro (3.5 s). Al elegir una se aplica el tema con `setTheme()`.

## HTML / Astro

```html
<mk-theme-picker></mk-theme-picker>
<mk-theme-picker show-hidden></mk-theme-picker>
<mk-theme-picker themes="neogreen,pink,oled"></mk-theme-picker>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  import { initTheme } from '@yewdiel21/motion-kit/theme';
  initTheme();
  defineElements(['mk-theme-picker']);
</script>
```

Con tus propias bolas (no genera ninguna):

```html
<div class="mk-theme-picker" id="picker">
  <button class="mk-swatch" data-mk-swatch="neogreen" style="--mk-swatch:#00e563" aria-label="Neogreen"></button>
  <button class="mk-swatch" data-mk-swatch="pink" style="--mk-swatch:#f7acff" aria-label="Pink"></button>
</div>
<script>createThemePicker(document.getElementById('picker'));</script>
```

## React

```tsx
<ThemeProvider defaultTheme="neogreen">
  <ThemePicker onChange={(id) => console.log(id)} />
</ThemeProvider>
```

`useTheme()` dentro del provider da `{ id, mode, resolved, setTheme, setMode }`.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `themes` | `themes="a,b"` | los 10 visibles | Ids y orden de las bolas |
| `showHidden` | `show-hidden` | `false` | Incluye los 9 temas que oculta |
| `labels.group` | `aria-label` | `'Tema'` | Nombre accesible del grupo |
| `animateIn` | `animate-in` | `true`; `false` dentro de un `<dialog>` | Entrada escalonada de las bolas al crearse. Dentro de un menú o diálogo la entrada es la del propio panel, así que no se repite en cada apertura |
| `onChange` | evento `mk:theme` en `document` | — | Tema elegido |

## Variables CSS

`--mk-swatch-size` (72px), `--mk-swatch-gap` (12px) y, por bola, `--mk-swatch` (su color).

## Accesibilidad

Grupo con nombre; cada bola es un botón con `aria-label` y `aria-pressed`. Con movimiento reducido no hay entrada ni transiciones.
