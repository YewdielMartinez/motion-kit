'use client';

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSteps, type StepsInstance } from './engine';

interface StepsContextValue {
  /** The step shown on the first render: React sets `hidden` once, then the engine owns it. */
  initial: number;
}

const StepsContext = createContext<StepsContextValue>({ initial: 0 });
const StepIndex = createContext(-1);

export interface StepsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Current step (0-based). Changing it flows to that step. */
  index?: number;
  onChange?: (index: number, previous: number) => void;
  /** A step is working: the chat background inside speeds up. */
  busy?: boolean;
  duration?: number;
  /** 'center' (default): the onboarding column, centred. 'start': steps pinned to the top-left. */
  align?: 'center' | 'start';
  children?: ReactNode;
}

function Root({ index = 0, onChange, busy = false, duration, align, className, children, ...props }: StepsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<StepsInstance | null>(null);
  const initial = useRef(index);
  const change = useLatest(onChange);
  useIsomorphicLayoutEffect(() => {
    const created = createSteps(ref.current, { index: initial.current, duration, onChange: (i, previous) => change.current?.(i, previous) });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // Created once; index and busy are pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsomorphicLayoutEffect(() => {
    void instance.current?.goTo(index);
  }, [index]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.busy(busy);
  }, [busy]);
  let count = 0;
  const numbered = Children.map(children, (child) =>
    isValidElement(child) && child.type === Step ? <StepIndex.Provider value={count++}>{child}</StepIndex.Provider> : child,
  );
  return (
    <StepsContext.Provider value={{ initial: initial.current }}>
      <div ref={ref} className={['mk-steps', className].filter(Boolean).join(' ')} data-mk-align={align === 'start' ? 'start' : undefined} {...props}>
        {numbered}
      </div>
    </StepsContext.Provider>
  );
}

function Step({ children, ...props }: HTMLAttributes<HTMLElement>) {
  const { initial } = useContext(StepsContext);
  const index = useContext(StepIndex);
  return (
    <section data-mk-step="" hidden={index !== initial} {...props}>
      {children}
    </section>
  );
}

/** The step number; the engine rolls it (React only writes the first value). */
function Counter(props: HTMLAttributes<HTMLSpanElement>) {
  const { initial } = useContext(StepsContext);
  return (
    <span data-mk-counter="" suppressHydrationWarning {...props}>
      {initial + 1}
    </span>
  );
}

/**
 * onboarding: <Steps index={i} busy={working}><ChatBackground /><Steps.Counter />
 * <Steps.Step><h2 data-mk-flow-item>…</h2></Steps.Step>…</Steps>. Steps must be direct children.
 */
export const Steps = Object.assign(Root, { Step, Counter });
