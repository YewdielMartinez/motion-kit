import type { CSSProperties } from 'react';

export interface FrostProps {
  /** Which edge the blur grows toward (default bottom). */
  position?: 'bottom' | 'top';
  /** Pin it to the window instead of the positioned parent. */
  fixed?: boolean;
  height?: number | string;
  /** Multiplies the five blurs (default 1). */
  strength?: number;
  className?: string;
  style?: CSSProperties;
}

/** Dousan's progressive frost: five blur layers. Put it inside a positioned container (or use `fixed`). */
export function Frost({ position = 'bottom', fixed = false, height, strength, className, style }: FrostProps) {
  const vars: Record<string, string> = {};
  if (height !== undefined) vars['--mk-frost-height'] = typeof height === 'number' ? `${height}px` : height;
  if (strength !== undefined) vars['--mk-frost-strength'] = String(strength);
  return (
    <div
      aria-hidden="true"
      className={['mk-frost', position === 'top' && 'mk-frost--top', fixed && 'mk-frost--fixed', className].filter(Boolean).join(' ')}
      style={{ ...style, ...vars } as CSSProperties}
    >
      <i />
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
