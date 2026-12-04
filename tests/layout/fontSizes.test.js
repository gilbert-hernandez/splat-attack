import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../../src/config/layout.js';

// Silkscreen is a pixel font drawn on an 8 px grid: any other size blurs it (SA-15).
// Sizes that aren't text: the ladder's face windows and the logo image.
const NOT_TEXT = new Set(['windows', 'logo']);
// The one exception (Gilbert, 2026-12-03): touch landscape's result rows stay at 21, since 24 doesn't
// fit two columns on the panel and 16 is under the phone readability floor.
export const OFF_GRID = new Set(['landscape.touch.result.breakdown', 'landscape.touch.result.stats']);

/** Every `size` in the layout, with its path, skipping the entries that aren't text. */
function textSizes(node, path = []) {
  if (node === null || typeof node !== 'object') return [];
  const found = [];
  for (const [key, value] of Object.entries(node)) {
    if (NOT_TEXT.has(key)) continue;
    if (key === 'size' && typeof value === 'number') {
      if (!OFF_GRID.has(path.join('.'))) found.push({ path: path.join('.'), size: value });
    } else found.push(...textSizes(value, [...path, key]));
  }
  return found;
}

describe('pixel font sizes', () => {
  it('every Silkscreen size in the layout, landscape, portrait and touch, is a multiple of 8', () => {
    const sizes = textSizes(LAYOUT);
    expect(sizes.length).toBeGreaterThan(50);
    expect(sizes.filter(({ size }) => size % 8 !== 0)).toEqual([]);
  });

  it('the touch landscape result rows are the only exception, at 21', () => {
    const { touch } = LAYOUT.landscape;
    expect([touch.result.breakdown.size, touch.result.stats.size]).toEqual([21, 21]);
  });
});
