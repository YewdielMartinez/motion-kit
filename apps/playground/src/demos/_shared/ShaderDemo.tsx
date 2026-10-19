import { useRef, type RefObject } from 'react';
import type { ShaderEffectInstance } from '@yewdiel21/motion-kit/gl';

export interface ShaderDemoProps {
  name: string;
  amount: number;
  max: number;
  label: string;
  stageRef: RefObject<HTMLDivElement | null>;
  effect: RefObject<ShaderEffectInstance | null>;
}

export default function ShaderDemo({ name, amount, max, label, stageRef, effect }: ShaderDemoProps) {
  const paused = useRef(false);
  return <div className="demo-stack">
    <p className="collection-kicker">{name}</p>
    <div className="shader-stage" ref={stageRef}>
      <img src={name === 'matcap' ? '/shaders/matcap.svg' : '/shaders/landscape-a.svg'} alt={name === 'matcap' ? 'Mapa de luz metálica, claro y azul' : 'Dunas rosadas bajo un sol de octubre'} width="1000" height="700" />
      {name === 'liquid-blend' && <img src="/shaders/landscape-b.svg" alt="" hidden width="1000" height="700" />}
    </div>
    <label className="shader-control">{label}<input type="range" min="0" max={max} step={max > 1 ? '.1' : '.005'} defaultValue={amount} onInput={(event) => effect.current?.setAmount(Number(event.currentTarget.value))} /></label>
    {name !== 'shader-grain' && <label className="shader-control">{name === 'liquid-blend' ? 'Mezcla A → B' : name === 'shader-blur' ? 'Dirección horizontal → vertical' : 'Giro del matcap'}<input type="range" min="0" max="1" step=".01" defaultValue={name === 'liquid-blend' ? '.5' : '0'} onInput={(event) => effect.current?.setProgress(Number(event.currentTarget.value))} /></label>}
    <button className="mk-button" onClick={(event) => {
      paused.current = !paused.current;
      if (paused.current) effect.current?.pause(); else effect.current?.resume();
      event.currentTarget.textContent = paused.current ? 'Continuar' : 'Pausar';
    }}>Pausar</button>
    <p className="out">use{name.split('-').map((part) => part[0]!.toUpperCase() + part.slice(1)).join('')}(ref) · movimiento reducido: composición fija.</p>
  </div>;
}
