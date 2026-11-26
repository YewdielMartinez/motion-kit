import { afterEach, describe, expect, it, vi } from 'vitest';

// Apps test their components in jsdom, which has no window.matchMedia. ScrollTrigger's registration calls
// gsap.matchMedia(), so registerMotion() used to throw there unless the app patched matchMedia in its setup.
describe('registerMotion without window.matchMedia', () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
    vi.resetModules();
  });

  it('registers the plugins and leaves a matchMedia that matches nothing', async () => {
    // @ts-expect-error jsdom's window, as an app's test runner gives it
    delete window.matchMedia;
    vi.resetModules();
    const { registerMotion, gsap, ScrollTrigger } = await import('../src/core/gsap');
    expect(() => registerMotion()).not.toThrow();
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
    const trigger = ScrollTrigger.create({ trigger: document.body });
    trigger.kill();
    expect(() => gsap.matchMedia().add('(min-width: 1px)', () => {}).revert()).not.toThrow();
  });

  it('keeps a matchMedia the page already has', async () => {
    const own = vi.fn(original);
    window.matchMedia = own as typeof window.matchMedia;
    vi.resetModules();
    const { registerMotion } = await import('../src/core/gsap');
    registerMotion();
    expect(window.matchMedia).toBe(own);
  });
});
