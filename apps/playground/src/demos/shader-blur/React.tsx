import { useRef } from 'react';
import { useShaderBlur } from '@yewdiel21/motion-kit/react';
import ShaderDemo from '../_shared/ShaderDemo';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const effect = useShaderBlur(ref, { amount: 5, progress: 0 });
  return <ShaderDemo name="shader-blur" amount={5} max={24} label="Desenfoque en píxeles" stageRef={ref} effect={effect} />;
}
