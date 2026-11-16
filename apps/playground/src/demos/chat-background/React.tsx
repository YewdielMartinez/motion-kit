import { useState } from 'react';
import { Chat, ChatBackground, RangeSlider, Select } from '@yewdiel21/motion-kit/react';
import type { ChatBackgroundPreset, ChatBackgroundVariant } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { PALETTES, PALETTE_OPTIONS, PRESET_OPTIONS, VARIANT_OPTIONS } from './palettes';
import './demo.css';

interface Line {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

const ANSWERS = ['Así queda. Prueba otra variante o mueve la velocidad.', 'Anotado. El fondo no frena el chat: sigue fluido.', 'Cambia la paleta y mira cómo se funde sin saltos.'];
const COUNT: Record<string, number> = { blobs: 2, aurora: 3, mesh: 4, dots: 2, grid: 2, plain: 1 };

export default function Demo() {
  const c = useCustomize();
  const [variant, setVariant] = useState('blobs');
  const [preset, setPreset] = useState('none');
  const [palette, setPalette] = useState('tema');
  const [blobs, setBlobs] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [blur, setBlur] = useState(1);
  const [energy, setEnergy] = useState(0);
  const [grain, setGrain] = useState(true);
  const [interactive, setInteractive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [lines, setLines] = useState<Line[]>([
    { id: 0, role: 'assistant', text: 'Hola. Cambia el fondo con los controles de abajo.' },
    { id: 1, role: 'user', text: '¿Y se nota al escribir?' },
  ]);
  const [pending, setPending] = useState(false);
  const [turn, setTurn] = useState(0);

  const shownVariant = (c.variant as string | undefined) ?? variant;
  const shownPreset = (c.preset as string | undefined) ?? preset;
  const send = (text: string) => {
    setLines((list) => [...list, { id: list.length + 10, role: 'user', text }]);
    setPending(true);
    setTimeout(() => {
      setLines((list) => [...list, { id: list.length + 10, role: 'assistant', text: ANSWERS[turn % ANSWERS.length]! }]);
      setTurn((n) => n + 1);
      setPending(false);
    }, 700);
  };
  const colorsText = (c.colors as string | undefined) || undefined;
  return (
    <div className="cbg-demo">
      <div className="cbg-stage" data-customize-target="">
        <Chat.Root onSend={send}>
          <ChatBackground
            variant={shownVariant as ChatBackgroundVariant}
            preset={shownPreset === 'none' ? undefined : (shownPreset as ChatBackgroundPreset)}
            colors={colorsText ?? PALETTES[palette]}
            blobs={(c.blobs as number | undefined) ?? blobs ?? undefined}
            size={c.size as number | undefined}
            blur={(c.blur as number | undefined) ?? blur}
            intensity={c.intensity as number | undefined}
            speed={(c.speed as number | undefined) ?? speed}
            grain={(c.grain as boolean | undefined) ?? grain}
            grainStrength={c.grainStrength as number | undefined}
            interactive={(c.interactive as boolean | undefined) ?? interactive}
            paused={(c.paused as boolean | undefined) ?? paused}
            energy={(c.energy as number | undefined) ?? energy}
          />
          <Chat.Messages pending={pending}>
            {lines.map((line) => (
              <Chat.Message key={line.id} role={line.role}>
                {line.text}
              </Chat.Message>
            ))}
          </Chat.Messages>
          <Chat.Composer />
        </Chat.Root>
      </div>
      <div className="cbg-controls">
        <label className="cbg-field">
          Variante
          <Select size="sm" label="Variante" options={VARIANT_OPTIONS} value={variant} onChange={setVariant} />
        </label>
        <label className="cbg-field">
          Preset
          <Select size="sm" label="Preset" options={PRESET_OPTIONS} value={preset} onChange={setPreset} />
        </label>
        <label className="cbg-field">
          Paleta
          <Select size="sm" label="Paleta" options={PALETTE_OPTIONS} value={palette} onChange={setPalette} />
        </label>
        <div className="cbg-field">
          Capas
          <RangeSlider min={2} max={5} step={1} label="Capas" value={blobs ?? COUNT[shownVariant] ?? 2} onInput={(v) => setBlobs(Number(v))} />
        </div>
        <div className="cbg-field">
          Velocidad
          <RangeSlider min={0} max={3} step={0.1} label="Velocidad" value={speed} onInput={(v) => setSpeed(Number(v))} formatValue={(n) => `${n.toFixed(1)}×`} />
        </div>
        <div className="cbg-field">
          Suavidad
          <RangeSlider min={0} max={1} step={0.05} label="Suavidad" value={blur} onInput={(v) => setBlur(Number(v))} formatValue={(n) => n.toFixed(2)} />
        </div>
        <div className="cbg-field">
          Energía
          <RangeSlider min={0} max={1.6} step={0.05} label="Energía" value={energy} onInput={(v) => setEnergy(Number(v))} formatValue={(n) => n.toFixed(2)} />
        </div>
        <div className="cbg-switches">
          <label className="cbg-switch">
            <input type="checkbox" role="switch" className="mk-switch" checked={grain} onChange={(event) => setGrain(event.target.checked)} />
            Grano
          </label>
          <label className="cbg-switch">
            <input type="checkbox" role="switch" className="mk-switch" checked={interactive} onChange={(event) => setInteractive(event.target.checked)} />
            Sigue al puntero
          </label>
          <label className="cbg-switch">
            <input type="checkbox" role="switch" className="mk-switch" checked={paused} onChange={(event) => setPaused(event.target.checked)} />
            Pausa
          </label>
        </div>
      </div>
    </div>
  );
}
