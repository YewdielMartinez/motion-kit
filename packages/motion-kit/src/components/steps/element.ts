import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSteps, type StepsInstance } from './engine';

/**
 * <mk-steps index="0">
 *   <mk-chat-background></mk-chat-background>
 *   <section data-mk-step><h2 data-mk-flow-item>Hola</h2><button data-mk-flow-item data-mk-step-next>Seguir</button></section>
 *   <section data-mk-step>…</section>
 * </mk-steps>
 * Emits `mk:step` (detail: index, previous, step) after each change.
 */
export class MkStepsElement extends MkElement<StepsInstance> {
  static options: Record<string, OptionType> = { index: 'number', duration: 'number', animateFirst: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createSteps(this, options);
  }

  // A new index moves to that step; rebuilding would jump without the flow.
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'index') void this.instance.goTo(Number(next) || 0);
    else super.attributeChangedCallback(name, previous, next);
  }

  next() {
    return this.instance?.next();
  }

  prev() {
    return this.instance?.prev();
  }

  goTo(index: number) {
    return this.instance?.goTo(index);
  }

  busy(on: boolean) {
    this.instance?.busy(on);
  }
}

export const defineSteps = () => defineElement('mk-steps', MkStepsElement);
