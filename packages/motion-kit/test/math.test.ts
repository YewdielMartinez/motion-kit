import { assert, describe, test } from 'vitest';
import { createSpring } from '../src/core/spring';
import { clamp, damp, lerp, mapRange, wrap } from '../src/core/math';
import { FRICTION, restingOffset, slideX, snapOffset, velocityFor } from '../src/recipes/curved-carousel/carousel-math';
import { pileLayers } from '../src/recipes/pile/pile-math';

describe('spring', () => {
  test('converges to target', () => {
    const s = createSpring();
    s.target.x = 100; s.target.y = -50;
    for (let i = 0; i < 600; i++) s.update(1);
    assert.ok(Math.abs(s.current.x - 100) < 0.05);
    assert.ok(Math.abs(s.current.y + 50) < 0.05);
  });

  test('matches Spencer first steps at dt=1 (stiffness .05, friction .8)', () => {
    const s = createSpring(0.05, 0.8);
    s.target.x = 100;
    s.update(1); assert.equal(s.current.x, 5);      // v = 0*.8 + 100*.05
    s.update(1); assert.equal(s.current.x, 13.75);  // v = 5*.8 + 95*.05 = 8.75
  });

  test('stays stable with large dt', () => {
    const s = createSpring();
    s.target.x = 100;
    for (let i = 0; i < 300; i++) s.update(3);
    assert.ok(Number.isFinite(s.current.x));
    assert.ok(Math.abs(s.current.x - 100) < 1);
  });
});

describe('math', () => {
  test('lerp', () => assert.equal(lerp(0, 10, 0.25), 2.5));
  test('clamp', () => { assert.equal(clamp(5, 0, 1), 1); assert.equal(clamp(-1, 0, 1), 0); });
  test('wrap handles negatives', () => { assert.equal(wrap(-1, 10), 9); assert.equal(wrap(23, 10), 3); });
  test('mapRange unclamped and clamped', () => {
    assert.equal(mapRange(5, 0, 10, 0, 1), 0.5);
    assert.equal(mapRange(20, 0, 10, 0, 1), 2);
    assert.equal(mapRange(20, 0, 10, 0, 1, true), 1);
  });
  test('damp moves toward target, frame-rate independent', () => {
    const one = damp(0, 100, 0.9, 2);
    const two = damp(damp(0, 100, 0.9, 1), 100, 0.9, 1);
    assert.ok(Math.abs(one - two) < 1e-9);
    assert.ok(one > 0 && one < 100);
  });
});

describe('carousel-math', () => {
  test('slideX wraps slides into [-step, length - step)', () => {
    // 5 slides, step 100 → length 500
    assert.equal(slideX(0, 0, 100, 500), 0);
    assert.equal(slideX(0, 150, 100, 500), 350);   // slid off the left, reappears at the right
    assert.equal(slideX(4, -100, 100, 500), 0);     // 400 + 100 + 100 = 600 → wraps to 100, minus step
  });

  test('restingOffset projects geometric decay', () => {
    // offset -= v each frame with v *= f → total = v * f / (1 - f)
    assert.ok(Math.abs(restingOffset(0, 10, 0.85) - (-10 * 0.85 / 0.15)) < 1e-9);
  });

  test('velocityFor reaches the target exactly in the limit', () => {
    const v = velocityFor(300, 0, FRICTION);
    assert.ok(Math.abs(restingOffset(0, v, FRICTION) - 300) < 1e-9);
  });

  test('snapOffset rounds the projected rest to the nearest centred slide', () => {
    // step 100, centre padding 50 → slide k centred when offset = k*100 - 50
    assert.equal(snapOffset(-40, 0, 100, 50, FRICTION), -50);
    assert.equal(snapOffset(40, 0, 100, 50, FRICTION), 50);
    assert.equal(snapOffset(-50, 0, 100, 50, FRICTION, 1), 50); // forced step to next slide
  });
});

describe('pile-math', () => {
  test('is deterministic per seed', () => {
    assert.deepEqual(pileLayers(3, 7), pileLayers(3, 7));
  });
  test('values stay inside Spencer ranges', () => {
    for (let seed = 0; seed < 50; seed++) {
      const layers = pileLayers(3, seed);
      layers.forEach((l, i) => {
        assert.ok(Math.abs(l.rotation) >= 2 && Math.abs(l.rotation) <= 5);
        assert.ok(Math.abs(l.offsetX) >= 4 && Math.abs(l.offsetX) <= 10);
        assert.equal(l.offsetY, (layers.length - i) * 5);
      });
    }
  });
  test('rotation sign alternates by layer', () => {
    const [a, b] = pileLayers(2, 1);
    assert.ok(Math.sign(a.rotation) !== Math.sign(b.rotation));
  });
});
