import { describe, expect, it } from 'vitest';
import { rivalLabel } from '../../src/match/ladder.js';

describe('rival label', () => {
  it('labels a rival by lap, number and style', () => {
    expect(rivalLabel(3)).toBe('L1 · RIVAL 3 · PAINTER');
    expect(rivalLabel(4, 'short')).toBe('L1 #4 BUILDER');
    expect(rivalLabel(5, 'long', 12)).toBe('L12 · RIVAL 5 · ACE');
  });
});
