import { gsap, EASE, Flip, registerMotion } from './gsap';
import { reduced } from './reduced';
import { createScope } from './scope';
import { TIMING } from './timing';
import { ringPulse, shake } from '../motion/micro';

/*
 * Chips (multi-select, tag-input): removable chips in a list. A chip that
 * arrives pops in (scale .6 → 1, blur 6 → 0, pop curve) while the others glide
 * to make room (Flip, layout spring); one that leaves folds away (its width,
 * padding and margin to 0 out of a blur, .22 s) and the rest close the gap.
 * Keyboard: from the field, ← reaches the last chip; ← / → move between chips,
 * Delete or Backspace removes the focused one, → past the last returns to the
 * field. arm() rings a chip that the next Backspace will remove; flash()
 * shakes and rings one (a duplicate, a value already chosen).
 */

export interface ChipItem {
  value: string;
  label: string;
}

export interface ChipsOptions {
  /** A chip's remove button wants out. */
  onRemove: (value: string) => void;
  /** The keyboard left the chips towards the field. */
  onExit?: () => void;
  /** Accessible name of a chip's remove button (default 'Quitar <label>'). */
  removeLabel?: (item: ChipItem) => string;
  disabled?: boolean;
}

export interface Chips {
  readonly element: HTMLUListElement;
  /** Show these chips in this order; arrivals pop in and departures fold away when `animate`. */
  set(items: ChipItem[], animate?: boolean): void;
  /** Ring a chip as the next to go (null: none). */
  arm(value: string | null): void;
  readonly armed: string | null;
  /** Shake and ring a chip. */
  flash(value: string): void;
  /** Focus the last chip (from the field). False when there are none. */
  focusLast(): boolean;
  destroy(): void;
}

const CLOSE = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>';

export function createChips(options: ChipsOptions): Chips {
  registerMotion();
  const scope = createScope();
  const list = document.createElement('ul');
  list.dataset.mkChips = '';
  list.setAttribute('role', 'list');
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    list.remove();
  });
  let armed: string | null = null;

  const chipOf = (value: string) => [...list.querySelectorAll<HTMLElement>('[data-mk-chip]')].find((chip) => chip.dataset.value === value && !chip.hasAttribute('data-mk-leaving')) ?? null;
  const present = () => [...list.querySelectorAll<HTMLElement>('[data-mk-chip]:not([data-mk-leaving])')];

  const make = (item: ChipItem) => {
    const chip = document.createElement('li');
    chip.dataset.mkChip = '';
    chip.dataset.value = item.value;
    chip.tabIndex = -1;
    const label = document.createElement('span');
    label.dataset.mkChipLabel = '';
    label.textContent = item.label;
    chip.append(label);
    if (!options.disabled) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.tabIndex = -1;
      remove.dataset.mkChipRemove = '';
      remove.setAttribute('aria-label', options.removeLabel ? options.removeLabel(item) : `Quitar ${item.label}`);
      remove.innerHTML = CLOSE;
      chip.append(remove);
    }
    return chip;
  };

  const leave = (chip: HTMLElement, animate: boolean) => {
    chip.setAttribute('data-mk-leaving', '');
    if (!animate || reduced()) return chip.remove();
    gsap.killTweensOf(chip);
    keep(
      gsap.to(chip, {
        width: 0,
        paddingLeft: 0,
        paddingRight: 0,
        marginLeft: 0,
        marginRight: 0,
        opacity: 0,
        scale: 0.8,
        filter: 'blur(6px)',
        duration: 0.22,
        ease: 'power2.in',
        onComplete: () => chip.remove(),
      }),
    );
  };

  const set = (items: ChipItem[], animate = true) => {
    const wanted = new Set(items.map((item) => item.value));
    const staying = present().filter((chip) => wanted.has(chip.dataset.value!));
    const state = animate && !reduced() && staying.length ? Flip.getState(staying) : null;
    for (const chip of present()) if (!wanted.has(chip.dataset.value!)) leave(chip, animate);
    const arriving: HTMLElement[] = [];
    let previous: HTMLElement | null = null;
    for (const item of items) {
      let chip = chipOf(item.value);
      if (!chip) {
        chip = make(item);
        arriving.push(chip);
      } else chip.querySelector<HTMLElement>('[data-mk-chip-label]')!.textContent = item.label;
      // Keep the given order; leaving chips stay where they were while they fold.
      if (previous) previous.after(chip);
      else list.prepend(chip);
      previous = chip;
    }
    if (armed && !wanted.has(armed)) armed = null;
    if (state) keep(Flip.from(state, { targets: staying, duration: TIMING.layoutTravel, ease: EASE.layoutReflow }));
    if (animate && arriving.length && !reduced()) {
      keep(gsap.fromTo(arriving, { scale: 0.6, opacity: 0, filter: 'blur(6px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.3, stagger: 0.04, ease: EASE.pop, clearProps: 'scale,opacity,filter,transform' }));
    }
  };

  const arm = (value: string | null) => {
    armed = value;
    for (const chip of present()) chip.toggleAttribute('data-mk-armed', chip.dataset.value === value);
    const chip = value ? chipOf(value) : null;
    if (chip && !reduced()) keep(gsap.fromTo(chip, { scale: 1.08 }, { scale: 1, duration: 0.3, ease: EASE.click, clearProps: 'scale' }));
  };

  scope.on(list, 'click', (event) => {
    const remove = (event.target as Element | null)?.closest('[data-mk-chip-remove]');
    const chip = remove?.closest<HTMLElement>('[data-mk-chip]');
    if (chip && !chip.hasAttribute('data-mk-leaving')) options.onRemove(chip.dataset.value!);
  });
  scope.on(list, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    const chip = (key.target as Element | null)?.closest<HTMLElement>('[data-mk-chip]');
    if (!chip) return;
    const chips = present();
    const index = chips.indexOf(chip);
    if (key.key === 'ArrowLeft') {
      key.preventDefault();
      chips[Math.max(0, index - 1)]?.focus();
    } else if (key.key === 'ArrowRight') {
      key.preventDefault();
      if (index >= chips.length - 1) options.onExit?.();
      else chips[index + 1]?.focus();
    } else if ((key.key === 'Delete' || key.key === 'Backspace') && !options.disabled) {
      key.preventDefault();
      const next = chips[index + 1] ?? chips[index - 1] ?? null;
      options.onRemove(chip.dataset.value!);
      if (next && next !== chip && next.isConnected && !next.hasAttribute('data-mk-leaving')) next.focus();
      else options.onExit?.();
    } else if (key.key === 'Escape' || key.key === 'Tab') {
      if (key.key === 'Escape') key.preventDefault();
      if (key.key === 'Escape') options.onExit?.();
    }
  });

  return {
    element: list,
    set,
    arm,
    get armed() {
      return armed;
    },
    flash(value) {
      const chip = chipOf(value);
      if (!chip) return;
      keep(shake(chip, 3));
      keep(ringPulse(chip));
    },
    focusLast() {
      const chips = present();
      chips[chips.length - 1]?.focus();
      return chips.length > 0;
    },
    destroy: () => scope.dispose(),
  };
}
