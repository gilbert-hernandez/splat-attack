import { expect, it } from 'vitest';
import { VIEW } from '../../src/config/view.js';
import { fillOnly, pulseAlpha } from '../../src/view/MeterView.js';

const pulse = { ticks: 40, minAlpha: 0.5 };

it('pulses a full meter from 1 down to the minimum and back over its period', () => {
  expect(pulseAlpha(0, pulse)).toBe(1);
  expect(pulseAlpha(10, pulse)).toBeCloseTo(0.75);
  expect(pulseAlpha(20, pulse)).toBeCloseTo(0.5);
  expect(pulseAlpha(30, pulse)).toBeCloseTo(0.75);
  expect(pulseAlpha(40, pulse)).toBe(1);
  expect(pulseAlpha(57, pulse)).toBe(pulseAlpha(17, pulse));
});

it('stays between the minimum and 1 on every tick with the configured pulse', () => {
  for (let t = 0; t < VIEW.meterPulse.ticks * 2; t++) {
    const a = pulseAlpha(t);
    expect(a).toBeGreaterThanOrEqual(VIEW.meterPulse.minAlpha - 1e-9);
    expect(a).toBeLessThanOrEqual(1);
  }
});

it('draws the fill alone only when the box is shorter than the frame art', () => {
  expect(fillOnly(6, 16)).toBe(true);
  expect(fillOnly(15, 16)).toBe(true);
  expect(fillOnly(16, 16)).toBe(false);
  expect(fillOnly(32, 16)).toBe(false);
});
