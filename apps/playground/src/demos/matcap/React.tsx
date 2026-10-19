import { useRef } from 'react';
import { useMatcap } from '@yewdiel21/motion-kit/react';
import ShaderDemo from '../_shared/ShaderDemo';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const effect = useMatcap(ref, { amount: 0.15, progress: 0 });
  return <ShaderDemo name="matcap" amount={0.15} max={1} label="Brillo" stageRef={ref} effect={effect} />;
}
