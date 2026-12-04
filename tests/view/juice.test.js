import { describe, expect, it } from 'vitest';
import { FLOW } from '../../src/config/flow.js';
import { VIEW } from '../../src/config/view.js';
import { formatScore } from '../../src/match/stats.js';
import ChainModel, { chainStyle } from '../../src/view/chainModel.js';
import InspireModel from '../../src/view/inspireModel.js';
import { punchScale, pulseAlpha } from '../../src/view/motion.js';
import PopupModel, { popupSize } from '../../src/view/popupModel.js';

const splat = (chain, points, cells = [{ col: 2, row: 10 }]) => ({
  type: 'splat',
  chain,
  points,
  groups: [{ color: 1, cells }],
});

describe('score popups', () => {
  it('shows each splat step on the player board as +points from its groups', () => {
    const model = new PopupModel(formatScore);
    model.tick(
      /** @type {any} */ ([
        splat(1, 1240, [
          { col: 1, row: 10 },
          { col: 3, row: 12 },
        ]),
      ]),
    );
    const [popup] = model.draw();
    expect(popup).toMatchObject({ text: '+1,240', col: 2.5, row: 11.5, rise: 0, alpha: 1 });
  });

  it('rises, fades over its last ticks, then goes', () => {
    const model = new PopupModel(formatScore);
    model.tick(/** @type {any} */ ([splat(1, 80)]));
    const { ticks, fadeTicks, rise } = VIEW.popups;
    for (let i = 1; i < ticks - fadeTicks; i++) model.tick([]);
    expect(model.draw()[0].alpha).toBe(1);
    model.tick([]);
    model.tick([]);
    const fading = model.draw()[0];
    expect(fading.alpha).toBeLessThan(1);
    expect(fading.rise).toBeGreaterThan(rise / 2);
    for (let i = 0; i < fadeTicks; i++) model.tick([]);
    expect(model.draw()).toEqual([]);
  });

  it("doesn't rise with reduced motion", () => {
    const model = new PopupModel(formatScore);
    model.tick(/** @type {any} */ ([splat(1, 80)]));
    for (let i = 0; i < 20; i++) model.tick([]);
    expect(model.draw(true)[0].rise).toBe(0);
  });

  it('shows larger points larger', () => {
    expect(popupSize(80)).toBeLessThan(popupSize(800));
    expect(popupSize(800)).toBeLessThan(popupSize(8000));
    for (const { size } of VIEW.popups.tiers) expect(size % 8).toBe(0);
  });

  it('keeps at most the configured number, the oldest giving way', () => {
    const model = new PopupModel(formatScore);
    for (let i = 1; i <= VIEW.popups.max + 2; i++) model.tick(/** @type {any} */ ([splat(i, i * 100)]));
    const texts = model.draw().map((p) => p.text);
    expect(texts).toHaveLength(VIEW.popups.max);
    expect(texts[0]).toBe('+300');
  });

  it('ignores everything but scoring splats, and starts empty after a reset', () => {
    const model = new PopupModel(formatScore);
    model.tick(/** @type {any} */ ([{ type: 'lock', cells: [] }, splat(1, 0)]));
    expect(model.draw()).toEqual([]);
    model.tick(/** @type {any} */ ([splat(1, 60)]));
    model.reset();
    expect(model.draw()).toEqual([]);
  });
});

describe('chain callout', () => {
  it('grows and warms from step 2 to step 5', () => {
    const two = chainStyle(2, 24);
    const five = chainStyle(5, 24);
    expect(five.size).toBeGreaterThan(two.size);
    expect(five.color).not.toBe(two.color);
    expect(chainStyle(9, 24)).toEqual(five);
    for (const step of FLOW.chainSteps) expect((24 + step.grow) % 8).toBe(0);
  });

  it('punches in on each step and settles in ticks', () => {
    const model = new ChainModel();
    model.tick(/** @type {any} */ ([splat(2, 100)]));
    expect(punchScale(model.punchAge(), VIEW.chainPunch)).toBe(VIEW.chainPunch.scale);
    for (let i = 0; i < VIEW.chainPunch.ticks; i++) model.tick([]);
    expect(punchScale(model.punchAge(), VIEW.chainPunch)).toBe(1);
    model.tick(/** @type {any} */ ([splat(3, 200)]));
    expect(punchScale(model.punchAge(), VIEW.chainPunch)).toBe(VIEW.chainPunch.scale);
    expect(punchScale(0, VIEW.chainPunch, true)).toBe(1);
  });
});

describe('inspiration tell', () => {
  it('shows the callout for a while after a bout starts and pulses while it lasts', () => {
    const model = new InspireModel();
    model.tick(false);
    expect(model.calloutAge()).toBeNull();
    expect(model.pulseAge()).toBeNull();
    model.tick(true);
    expect(model.calloutAge()).toBe(0);
    for (let i = 0; i < VIEW.inspire.calloutTicks; i++) model.tick(true);
    expect(model.calloutAge()).toBeNull();
    expect(model.pulseAge()).not.toBeNull();
    model.tick(false);
    expect(model.pulseAge()).toBeNull();
  });

  it('starts a new callout for each bout, and nothing after a reset', () => {
    const model = new InspireModel();
    model.tick(true);
    for (let i = 0; i < 200; i++) model.tick(false);
    model.tick(true);
    expect(model.calloutAge()).toBe(0);
    model.reset();
    expect(model.calloutAge()).toBeNull();
  });

  it('pulses between full and the minimum alpha', () => {
    const { pulse } = VIEW.inspire;
    expect(pulseAlpha(0, pulse)).toBe(1);
    expect(pulseAlpha(pulse.ticks / 2, pulse)).toBeCloseTo(pulse.minAlpha);
  });
});
