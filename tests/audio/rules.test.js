import { describe, expect, it } from 'vitest';
import { chainSemitones, jitter, rateFor, throttle } from '../../src/audio/rules.js';
import { seeded } from '../support/rng.js';

describe('throttle', () => {
  const cfg = { minIntervalMs: 60, maxVoices: 2 };

  it('accepts the first request', () => {
    expect(throttle({ lastMs: null, voices: 0 }, 0, cfg)).toBe(true);
  });

  it('drops a request inside the minimum interval and accepts one at it', () => {
    expect(throttle({ lastMs: 1000, voices: 0 }, 1059, cfg)).toBe(false);
    expect(throttle({ lastMs: 1000, voices: 0 }, 1060, cfg)).toBe(true);
  });

  it('drops a request while the voice cap is reached', () => {
    expect(throttle({ lastMs: 0, voices: 2 }, 10000, cfg)).toBe(false);
    expect(throttle({ lastMs: 0, voices: 1 }, 10000, cfg)).toBe(true);
  });

  it('never drops on interval when it is 0', () => {
    expect(throttle({ lastMs: 5, voices: 0 }, 5, { minIntervalMs: 0, maxVoices: 2 })).toBe(true);
  });
});

describe('chainSemitones', () => {
  const cfg = { step: 2, max: 6 };

  it('starts at the base pitch on step 2 and steps up to the cap', () => {
    expect([2, 3, 4, 5, 6].map((chain) => chainSemitones(chain, cfg))).toEqual([0, 2, 4, 6, 6]);
  });

  it('never goes below the base pitch', () => {
    expect(chainSemitones(1, cfg)).toBe(0);
  });
});

describe('jitter', () => {
  it('stays within ±range and varies', () => {
    const rng = seeded(7);
    const values = Array.from({ length: 200 }, () => jitter(rng, 1));
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(Math.min(...values)).toBeLessThan(-0.5);
    expect(Math.max(...values)).toBeGreaterThan(0.5);
  });

  it('is 0 for a range of 0 without using the rng', () => {
    expect(jitter(() => 0.9, 0)).toBe(0);
  });
});

describe('rateFor', () => {
  it('doubles per octave', () => {
    expect(rateFor(0)).toBe(1);
    expect(rateFor(12)).toBeCloseTo(2);
    expect(rateFor(-12)).toBeCloseTo(0.5);
  });
});
