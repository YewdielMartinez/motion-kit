import { useRef } from 'react';
import { useShaderGrain } from '@yewdiel21/motion-kit/react';
import ShaderDemo from '../_shared/ShaderDemo';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const effect = useShaderGrain(ref, { amount: 0.07, progress: 0 });
  return <ShaderDemo name="shader-grain" amount={0.07} max={0.4} label="Intensidad del grano" stageRef={ref} effect={effect} />;
}
