import { afterEach, describe, expect, test } from 'vitest';
import { mount } from './helpers';
import { createJoinedCta } from '../src/recipes/joined-cta/create-joined-cta';
import { createImageZoom } from '../src/recipes/image-zoom/create-image-zoom';

afterEach(() => { document.body.innerHTML = ''; });

describe('reference interaction recipes', () => {
  test('joined CTA stays expanded while focus remains inside, then restores exact markup', () => {
    const root = mount('<button style="color:red" class="mk-joined-cta"><span>KEEP</span><span>IN</span><span>TOUCH</span></button>').firstElementChild as HTMLButtonElement;
    const before = root.outerHTML;
    const instance = createJoinedCta(root, { duration: .8 });
    root.focus();
    root.dispatchEvent(new Event('pointerenter'));
    root.dispatchEvent(new Event('pointerleave'));
    expect(instance.expanded).toBe(true);
    root.blur();
    expect(instance.expanded).toBe(false);
    instance.destroy(); instance.destroy(); instance.expand();
    expect(root.outerHTML).toBe(before);
  });
  test('image zoom preserves an existing active/style attribute and cancels listeners on destroy', () => {
    const root = mount('<button class="mk-image-zoom" data-mk-active="previous" style="--custom:2"><span data-mk-zoom-frame><img alt="Example" /></span></button>').firstElementChild as HTMLButtonElement;
    const before = root.cloneNode(true);
    const instance = createImageZoom(root, { frameScale: 1.15, imageScale: 1.3 });
    root.dispatchEvent(new Event('pointerenter'));
    expect(instance.active).toBe(true);
    root.dispatchEvent(new Event('pointerleave'));
    expect(instance.active).toBe(false);
    instance.destroy(); instance.destroy();
    root.dispatchEvent(new Event('pointerenter'));
    expect(root.isEqualNode(before)).toBe(true);
  });
});

describe('joined-cta spacing', () => {
  test('joined, the three words get offsets that leave equal spaces and centre the phrase', async () => {
    const { createJoinedCta } = await import('../src/recipes/joined-cta/create-joined-cta');
    document.body.innerHTML = '<button class="mk-joined-cta"><span>KEEP</span><span>IN</span><span>TOUCH</span></button>';
    const root = document.querySelector<HTMLElement>('.mk-joined-cta')!;
    const words = [...root.children] as HTMLElement[];
    // 280 px capsule; boxes 120 / 70 / 90 px; text 40 / 20 / 60 px at 16 px.
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 280 });
    [120, 70, 90].forEach((width, i) => Object.defineProperty(words[i], 'offsetWidth', { configurable: true, value: width }));
    const widths: Record<string, number> = { KEEP: 40, IN: 20, TOUCH: 60 };
    const original = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const width = this.parentElement === root && !words.includes(this) ? (widths[this.textContent ?? ''] ?? 0) : 0;
      return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON() {} } as DOMRect;
    };
    root.style.fontSize = '16px';
    const instance = createJoinedCta(root);
    HTMLElement.prototype.getBoundingClientRect = original;
    const x = (n: number) => parseFloat(root.style.getPropertyValue(`--mk-joined-x${n}`));
    // Text centres after the offsets (box centres 60 / 155 / 235).
    const centres = [60 + x(1), 155 + x(2), 235 + x(3)];
    const left = [centres[0]! - 20, centres[1]! - 10, centres[2]! - 30];
    const right = [centres[0]! + 20, centres[1]! + 10, centres[2]! + 30];
    expect(left[1]! - right[0]!).toBeCloseTo(left[2]! - right[1]!, 1);
    expect(left[0]! + right[2]!).toBeCloseTo(280, 1);
    instance.destroy();
    expect(root.style.getPropertyValue('--mk-joined-x1')).toBe('');
  });
});
