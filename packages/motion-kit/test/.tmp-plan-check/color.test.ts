import { describe, expect, test } from 'vitest';
import {
  areaBackground, channelGradient, channelText, formatColor, getChannel, hslToHsv, hsvToHsl, hsvToRgb, luminance, parseColor, rgbToHsv, sameColor, setChannel, toHex, toHsva,
} from './color';

const orange = parseColor('#ff8800')!;

describe('color maths', () => {
  test('hsv ↔ rgb: primaries, a dark blue, and a grey that keeps its hue', () => {
    expect(hsvToRgb({ h: 0, s: 100, v: 100, a: 1 })).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(hsvToRgb({ h: 120, s: 100, v: 100, a: 1 })).toEqual({ r: 0, g: 255, b: 0, a: 1 });
    expect(hsvToRgb({ h: 240, s: 100, v: 50, a: 1 })).toEqual({ r: 0, g: 0, b: 128, a: 1 });
    expect(rgbToHsv({ r: 255, g: 255, b: 0, a: 1 })).toEqual({ h: 60, s: 100, v: 100, a: 1 });
    expect(rgbToHsv({ r: 128, g: 128, b: 128, a: 1 }, 210).h).toBe(210);
  });

  test('hsv ↔ hsl', () => {
    expect(hsvToHsl({ h: 0, s: 100, v: 100, a: 1 })).toEqual({ h: 0, s: 100, l: 50, a: 1 });
    expect(hslToHsv({ h: 200, s: 100, l: 50, a: 1 })).toEqual({ h: 200, s: 100, v: 100, a: 1 });
    expect(hsvToHsl({ h: 0, s: 0, v: 100, a: 1 }).l).toBe(100);
  });

  test('parses hex, rgb() and hsl(); rejects anything else', () => {
    expect(toHex(parseColor('#f80')!)).toBe('#ff8800');
    expect(toHex(parseColor('FF880080')!)).toBe('#ff880080');
    expect(parseColor('#ff880080')!.a).toBe(0.502);
    expect(toHex(parseColor('rgb(255 136 0 / 50%)')!)).toBe('#ff880080');
    expect(toHex(parseColor('rgba(255, 136, 0, 0.5)')!)).toBe('#ff880080');
    expect(toHex(parseColor('hsl(32deg 100% 50%)')!)).toBe('#ff8800');
    expect(toHex(parseColor('hsla(32, 100%, 50%, 1)')!)).toBe('#ff8800');
    expect(parseColor('#808080', 210)!.h).toBe(210);
    for (const junk of ['', 'naranja', '#ff88g0', '#12345', 'rgb(1, 2)', 'hsl(a b c)', 'rgb(1 2 3 / x)']) expect(parseColor(junk), junk).toBeNull();
  });

  test('formats hex, rgb and hsl (alpha only when translucent)', () => {
    expect(formatColor(orange, 'hex')).toBe('#ff8800');
    expect(formatColor(orange, 'rgb')).toBe('rgb(255 136 0)');
    expect(formatColor(orange, 'hsl')).toBe('hsl(32 100% 50%)');
    expect(formatColor({ ...orange, a: 0.5 }, 'rgb')).toBe('rgb(255 136 0 / 0.5)');
    expect(formatColor({ ...orange, a: 0.5 }, 'hex')).toBe('#ff880080');
  });

  test('reads and writes channels (clamped)', () => {
    expect(getChannel(orange, 'red')).toBe(255);
    expect(getChannel(orange, 'green')).toBe(136);
    expect(Math.round(getChannel(orange, 'lightness'))).toBe(50);
    expect(toHex(setChannel(orange, 'hue', 200))).toBe('#00aaff');
    expect(toHex(setChannel(orange, 'blue', 255))).toBe('#ff88ff');
    expect(setChannel(orange, 'alpha', 2).a).toBe(1);
    const white = setChannel(orange, 'lightness', 100);
    expect(toHex(white)).toBe('#ffffff');
    expect(white.h).toBe(orange.h);
  });

  test('slider tracks and the area background', () => {
    expect(channelGradient(orange, 'hue')).toBe(
      'linear-gradient(to right, rgb(255 0 0), rgb(255 255 0), rgb(0 255 0), rgb(0 255 255), rgb(0 0 255), rgb(255 0 255), rgb(255 0 0))',
    );
    expect(channelGradient(orange, 'alpha')).toBe('linear-gradient(to right, rgb(255 136 0 / 0), rgb(255 136 0))');
    expect(channelGradient(orange, 'lightness', 'to top')).toBe('linear-gradient(to top, rgb(0 0 0), rgb(255 136 0), rgb(255 255 255))');
    expect(areaBackground(32)).toBe('linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(32 100% 50%))');
  });

  test('luminance and sameColor', () => {
    expect(luminance(parseColor('#fff')!)).toBe(1);
    expect(luminance(parseColor('#000')!)).toBe(0);
    expect(sameColor(parseColor('#fff')!, parseColor('rgb(255, 255, 255)')!)).toBe(true);
    expect(sameColor(orange, { ...orange, a: 0.5 })).toBe(false);
  });

  test('toHsva and channelText', () => {
    expect(toHsva('nope', orange)).toEqual(orange);
    expect(toHsva(undefined).h).toBe(0);
    expect(toHex(toHsva('#00aaff'))).toBe('#00aaff');
    const es = new Intl.NumberFormat('es', { maximumFractionDigits: 0 });
    expect(channelText('hue', 210.4, es)).toBe('210°');
    expect(channelText('alpha', 0.502, es)).toBe('50 %');
    expect(channelText('red', 136, es)).toBe('136');
    expect(channelText('saturation', 64.2, es)).toBe('64 %');
  });
});
