import { useState } from 'react';
import { Menu } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const [value, setValue] = useState('Elige una sección.');
  return <div className="demo-stack collection-stage">
    <p className="collection-kicker">SIENA · ADMIT ONE</p>
    <h2 className="collection-title">Tu siguiente<br />escena.</h2>
    <Menu.Root ticket onSelect={setValue}>
      <Menu.Trigger className="mk-button mk-button--primary">Abrir boleto ↗</Menu.Trigger>
      <Menu.Content aria-label="Secciones del festival">
        <p data-mk-label="">FILM FOUNDATION / 026</p>
        <Menu.Item value="Películas">01 — Películas</Menu.Item>
        <Menu.Item value="Archivo">02 — Archivo</Menu.Item>
        <Menu.Item value="Contacto">03 — Contacto</Menu.Item>
      </Menu.Content>
    </Menu.Root>
    <p className="out" aria-live="polite">{value}</p>
  </div>;
}
