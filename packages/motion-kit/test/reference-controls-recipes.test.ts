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
