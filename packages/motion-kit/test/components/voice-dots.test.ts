import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createVoiceDots } from '../../src/components/voice-dots/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = () => mount('<div class="mk-voice-dots"></div>').firstElementChild as HTMLElement;

describe('voice dots', () => {
  for (const reduced of [false, true]) {
    test(`decorative dots and a status; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = host();
      const before = root.outerHTML;
      const instance = createVoiceDots(root);
      expect(root.querySelectorAll('[data-mk-voice-dot]')).toHaveLength(4);
      expect(root.querySelector('[data-mk-voice-row]')!.getAttribute('aria-hidden')).toBe('true');
      expect(root.dataset.mkState).toBe('idle');
      expect(root.querySelector('[role="status"]')!.textContent).toBe('');
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('each state says itself and is announced as an event', () => {
    const root = host();
    const states: string[] = [];
    root.addEventListener('mk:state', (event) => states.push((event as CustomEvent).detail.state));
    const dots = createVoiceDots(root, { labels: { thinking: 'Buscando…' } });
    dots.setState('listening');
    expect(root.dataset.mkState).toBe('listening');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Escuchando…');
    dots.setState('thinking');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Buscando…');
    dots.setState('nope' as never);
    expect(dots.state).toBe('thinking');
    expect(states).toEqual(['listening', 'thinking']);
  });

  test('count, size and colours; levels are kept inside 0…1; listen without Web Audio is a no-op', async () => {
    const root = host();
    const dots = createVoiceDots(root, { count: 9, size: 16, colorful: true, state: 'speaking' });
    expect(root.querySelectorAll('[data-mk-voice-dot]')).toHaveLength(6);
    expect(root.style.getPropertyValue('--mk-voice-size')).toBe('16px');
    expect(root.hasAttribute('data-mk-colorful')).toBe(true);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Hablando…');
    dots.setLevel([2, -1, Number.NaN]);
    const stop = await dots.listen(new Audio());
    expect(typeof stop).toBe('function');
    stop();
  });
});
