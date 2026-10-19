'use client';

import { useEffect, useRef, useState } from 'react';
import { tweenNumber } from '../motion/count';

export interface AnimatedNumberProps {
  value: number;
  /** How the shown value is written. Default: whole numbers. */
  format?: (shown: number) => string;
  /** Seconds. Default 0.6 (Stepbro's numberSoft); prices use 0.7. */
  duration?: number;
}

const whole = (shown: number) => String(Math.round(shown));

/** A number that counts to each new value from the one shown (Stepbro's AnimatedNumber). */
export function AnimatedNumber({ value, format = whole, duration }: AnimatedNumberProps) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const tween = tweenNumber(current.current, value, (next) => {
      current.current = next;
      setShown(next);
    }, { duration });
    return () => {
      tween?.kill();
    };
  }, [value, duration]);
  return <>{format(shown)}</>;
}
