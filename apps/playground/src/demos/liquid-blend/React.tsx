import { useRef } from 'react';
import { useLiquidBlend } from '@yewdiel21/motion-kit/react';
import ShaderDemo from '../_shared/ShaderDemo';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const effect = useLiquidBlend(ref, { amount: 0.15, progress: 0.5 });
  return <ShaderDemo name="liquid-blend" amount={0.15} max={0.6} label="Deformación" stageRef={ref} effect={effect} />;
}
