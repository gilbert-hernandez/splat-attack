import { describe, expect, it } from 'vitest';
import { RULES, RULES_VERSION } from '../../src/config/rules.js';

describe('rules config', () => {
  it('has a positive integer rulesVersion', () => {
    expect(Number.isInteger(RULES_VERSION) && RULES_VERSION >= 1).toBe(true);
  });

  it('runs the speed bonus out by the time overtime starts', () => {
    const { speedPoints, speedDecay, decayTicks } = RULES.bonus;
    expect(speedPoints - speedDecay * Math.floor(RULES.overtime.startTick / decayTicks)).toBeLessThanOrEqual(0);
  });

  it('keeps the lap floors positive and the pace percent below 100', () => {
    const { minActEvery, minDropDelay, lapPacePercent, levelsPerLap } = RULES.ladder;
    expect(minActEvery).toBeGreaterThan(0);
    expect(minDropDelay).toBeGreaterThan(0);
    expect(lapPacePercent).toBeGreaterThan(0);
    expect(lapPacePercent).toBeLessThan(100);
    expect(levelsPerLap).toBeGreaterThanOrEqual(0);
  });

  it('grows overtime pressure up to its most', () => {
    const { first, step, max, everyTicks } = RULES.overtime;
    expect(first).toBeGreaterThan(0);
    expect(step).toBeGreaterThanOrEqual(0);
    expect(max).toBeGreaterThanOrEqual(first);
    expect(everyTicks).toBeGreaterThan(0);
  });
});
