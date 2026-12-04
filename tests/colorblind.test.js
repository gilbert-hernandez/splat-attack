import { describe, expect, it } from 'vitest';
import {
  SIMULATIONS,
  VIEWS,
  channels,
  closestPairs,
  deltaE,
  formatPairs,
  simulate,
  svgValues,
} from '../scripts/colorblindCore.js';
import { VIEW } from '../src/config/view.js';

describe('colorblind check math', () => {
  it('captures five views: unfiltered and four simulations', () => {
    expect(VIEWS).toEqual(['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'grayscale']);
  });

  it('leaves white white and grays gray under every simulation', () => {
    for (const m of Object.values(SIMULATIONS)) {
      for (const c of simulate([1, 1, 1], m)) expect(c).toBeCloseTo(1, 2);
    }
    const [r, g, b] = simulate(channels(0xf0401a), SIMULATIONS.grayscale);
    expect(r).toBeCloseTo(g, 6);
    expect(g).toBeCloseTo(b, 6);
  });

  it('measures the same color as 0 apart and black from white as 100', () => {
    expect(deltaE([0.3, 0.5, 0.7], [0.3, 0.5, 0.7])).toBe(0);
    expect(deltaE([0, 0, 0], [1, 1, 1])).toBeCloseTo(100, 0);
  });

  it('red and green land closer for protanopes than unfiltered', () => {
    const red = channels(VIEW.paintColors.red);
    const green = channels(VIEW.paintColors.green);
    expect(deltaE(simulate(red, SIMULATIONS.protanopia), simulate(green, SIMULATIONS.protanopia))).toBeLessThan(
      deltaE(red, green),
    );
  });

  it('reports one closest pair per view, with names from the palette', () => {
    const pairs = closestPairs(VIEW.paintColors);
    expect(pairs.map((p) => p.view)).toEqual(VIEWS);
    for (const { a, b, deltaE: d } of pairs) {
      expect(Object.keys(VIEW.paintColors)).toContain(a);
      expect(Object.keys(VIEW.paintColors)).toContain(b);
      expect(d).toBeGreaterThanOrEqual(0);
    }
    expect(formatPairs(pairs)).toHaveLength(5);
  });

  it('writes a 4×5 feColorMatrix that keeps alpha', () => {
    const values = svgValues(SIMULATIONS.grayscale).split(' ').map(Number);
    expect(values).toHaveLength(20);
    expect(values.slice(15)).toEqual([0, 0, 0, 1, 0]);
  });
});
