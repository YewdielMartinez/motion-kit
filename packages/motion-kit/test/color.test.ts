import { describe, expect, test } from 'vitest';
import {
  areaBackground, channelGradient, channelText, formatColor, getChannel, luminance, parseColor, sameColor, setChannel, toHex, toHsva,
} from '../src/core/color';

describe('colour model', () => {
  test('parses hex in every length', () => {
    expect(parseColor('#ff8800')).toEqual({ h: 32, s: 100, v: 100, a: 1 });
    expect(toHex(parseColor('#f80')!)).toBe('#ff8800');
    expect(toHex(parseColor('ff880080')!)).toBe('#ff880080');
    expect(toHex(parseColor('#f808')!)).toBe('#ff880088');
    expect(parseColor('#ff88')).not.toBeNull();
    expect(parseColor('#ff88000')).toBeNull();
  });

  test('parses rgb() and hsl() in comma and space syntax, with alpha', () => {
    expect(toHex(parseColor('rgb(255, 136, 0)')!)).toBe('#ff8800');
    expect(toHex(parseColor('rgba(255, 136, 0, .5)')!)).toBe('#ff880080');
    expect(toHex(parseColor('rgb(255 136 0 / 50%)')!)).toBe('#ff880080');
    expect(toHex(parseColor('rgb(100% 0% 0%)')!)).toBe('#ff0000');
    expect(toHex(parseColor('hsl(200 100% 50%)')!)).toBe('#00aaff');
    expect(toHex(parseColor('hsla(200deg, 100%, 50%, 0.5)')!)).toBe('#00aaff80');
    expect(toHex(parseColor('hsl(0.5turn 100% 50%)')!)).toBe('#00ffff');
  });

  test('rejects what is not a colour', () => {
    for (const text of ['', 'naranja', 'rgb(1, 2)', 'rgb(1 2 3 4 5)', 'hsl(a b c)', '#gg0000', 'rgb(1, 2, 3 / 1)']) expect(parseColor(text), text).toBeNull();
  });

  test('round-trips every 8-bit hex it formats', () => {
    for (const hex of ['#123456', '#000000', '#ffffff', '#7f7f7f', '#22c55e', '#a855f7', '#010203']) expect(toHex(parseColor(hex)!)).toBe(hex);
  });

  test('formats hex, rgb and hsl; alpha only below 1', () => {
    const orange = parseColor('#ff8800')!;
    expect(formatColor(orange, 'rgb')).toBe('rgb(255 136 0)');
    expect(formatColor(orange, 'hsl')).toBe('hsl(32 100% 50%)');
    expect(formatColor({ ...orange, a: 0.5 }, 'rgb')).toBe('rgb(255 136 0 / 0.5)');
    expect(formatColor({ ...orange, a: 0.5 }, 'hsl')).toBe('hsl(32 100% 50% / 0.5)');
    expect(formatColor(orange)).toBe('#ff8800');
  });

  test('a grey keeps the hue it is given', () => {
    expect(parseColor('#808080', 210)!.h).toBe(210);
    expect(parseColor('hsl(10 0% 40%)', 210)!.h).toBe(210);
    expect(toHsva('#ffffff', { h: 120, s: 0, v: 0, a: 1 }).h).toBe(120);
    const grey = setChannel({ h: 200, s: 0, v: 50, a: 1 }, 'red', 200);
    expect(getChannel(grey, 'red')).toBe(200);
    expect(setChannel({ h: 200, s: 50, v: 50, a: 1 }, 'saturation', 0).h).toBe(200);
  });

  test('channels read and write in their own ranges', () => {
    const orange = parseColor('#ff8800')!;
    expect(getChannel(orange, 'hue')).toBe(32);
    expect(getChannel(orange, 'green')).toBe(136);
    expect(getChannel(orange, 'lightness')).toBe(50);
    expect(toHex(setChannel(orange, 'hue', 200))).toBe('#00aaff');
    expect(toHex(setChannel(orange, 'lightness', 100))).toBe('#ffffff');
    expect(setChannel(orange, 'alpha', 3).a).toBe(1);
    expect(toHex(setChannel(orange, 'blue', 255))).toBe('#ff88ff');
    expect(channelText('hue', 210)).toBe('210°');
    expect(channelText('alpha', 0.5)).toBe('50 %');
    expect(channelText('saturation', 64)).toBe('64 %');
    expect(channelText('red', 136)).toBe('136');
    expect(toHsva(undefined)).toEqual({ h: 0, s: 100, v: 100, a: 1 });
    expect(sameColor(parseColor('#f80')!, parseColor('rgb(255 136 0)')!)).toBe(true);
  });

  test('gradients for tracks and the area; luminance', () => {
    const orange = parseColor('#ff8800')!;
    expect(channelGradient(orange, 'hue')).toBe(
      'linear-gradient(to right, rgb(255 0 0), rgb(255 255 0), rgb(0 255 0), rgb(0 255 255), rgb(0 0 255), rgb(255 0 255), rgb(255 0 0))',
    );
    expect(channelGradient(orange, 'alpha', 'to top')).toBe('linear-gradient(to top, rgb(255 136 0 / 0), rgb(255 136 0))');
    expect(channelGradient(orange, 'brightness')).toBe('linear-gradient(to right, rgb(0 0 0), rgb(255 136 0))');
    expect(areaBackground(32)).toContain('hsl(32 100% 50%)');
    expect(luminance(parseColor('#ffffff')!)).toBeCloseTo(1);
    expect(luminance(parseColor('#000000')!)).toBe(0);
  });
});
