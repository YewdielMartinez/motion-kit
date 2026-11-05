import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createGlowCard, type GlowCardInstance } from './engine';

/**
 * One card:      <mk-glow-card class="mk-glow-card">…</mk-glow-card>
 * A lit group:   <mk-glow-card class="grid" proximity="160">
 *                  <a class="mk-glow-card" href="/a">…</a>
 *                  <a class="mk-glow-card" href="/b">…</a>
 *                </mk-glow-card>
 * Existing cards: <mk-glow-card selector=".door">…</mk-glow-card>
 */
export class MkGlowCardElement extends MkElement<GlowCardInstance> {
  static options: Record<string, OptionType> = {
    glowColor: 'string',
    size: 'number',
    intensity: 'number',
    borderWidth: 'number',
    radius: 'number',
    proximity: 'number',
    fill: 'boolean',
    selector: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createGlowCard(this, options);
  }

  get cards() {
    return this.instance?.cards ?? [];
  }
}

export const defineGlowCard = () => defineElement('mk-glow-card', MkGlowCardElement);
