import { describe, expect, it } from 'vitest';
import { VIEW } from '../../src/config/view.js';
import ShakeModel from '../../src/view/shakeModel.js';

const drop = (n) => ({ type: 'drop', cells: Array.from({ length: n }, (_, i) => ({ col: i % 7, row: 0 })) });
const splat = (chain) => ({ type: 'splat', chain, groups: [], points: 0 });
const bomb = { type: 'bomb', target: { col: 3, row: 5 }, cells: [{ col: 3, row: 5, was: 1 }], color: 1 };

/** The largest offset over the next `ticks` ticks. */
function biggest(model, ticks = 6) {
  let most = 0;
  for (let i = 0; i < ticks; i++) {
    const { x, y } = model.offset();
    most = Math.max(most, Math.abs(x), Math.abs(y));
    model.tick([]);
  }
  return most;
}

describe('screen shake', () => {
  it('shakes harder for more gunk', () => {
    const one = new ShakeModel();
    one.tick(/** @type {any} */ ([drop(1)]));
    const six = new ShakeModel();
    six.tick(/** @type {any} */ ([drop(6)]));
    expect(six.strength()).toBeGreaterThan(one.strength());
    expect(biggest(six)).toBeGreaterThan(biggest(one));
  });

  it('shakes from chain step 3, harder for longer chains, not at step 2', () => {
    const two = new ShakeModel();
    two.tick(/** @type {any} */ ([splat(2)]));
    expect(two.strength()).toBe(0);
    const three = new ShakeModel();
    three.tick(/** @type {any} */ ([splat(3)]));
    const five = new ShakeModel();
    five.tick(/** @type {any} */ ([splat(5)]));
    expect(three.strength()).toBeGreaterThan(0);
    expect(five.strength()).toBeGreaterThan(three.strength());
  });

  it('shakes on a Bomb and on topping out', () => {
    for (const event of [bomb, { type: 'over', score: 0 }]) {
      const model = new ShakeModel();
      model.tick(/** @type {any} */ ([event]));
      expect(model.strength()).toBeGreaterThan(0);
    }
  });

  it('a new shake replaces a weaker one and never adds to it', () => {
    const model = new ShakeModel();
    model.tick(/** @type {any} */ ([bomb]));
    const strong = model.strength();
    model.tick(/** @type {any} */ ([drop(1)]));
    expect(model.strength()).toBeLessThanOrEqual(strong);
    model.tick(/** @type {any} */ ([splat(7)]));
    expect(model.strength()).toBe(Math.min(8, VIEW.shake.max));
  });

  it('never goes past the most', () => {
    const model = new ShakeModel();
    model.tick(/** @type {any} */ ([splat(12), drop(30), { type: 'over', score: 0 }]));
    expect(model.strength()).toBeLessThanOrEqual(VIEW.shake.max);
  });

  it('fades back to exactly still', () => {
    const model = new ShakeModel();
    model.tick(/** @type {any} */ ([bomb]));
    for (let i = 0; i < VIEW.shake.ticks; i++) model.tick([]);
    expect(model.strength()).toBe(0);
    expect(model.offset()).toEqual({ x: 0, y: 0 });
  });

  it('gives whole-pixel offsets, the same for the same ticks', () => {
    const run = () => {
      const model = new ShakeModel();
      model.tick(/** @type {any} */ ([splat(4)]));
      const offsets = [];
      for (let i = 0; i < 10; i++) {
        offsets.push(model.offset());
        model.tick([]);
      }
      return offsets;
    };
    const offsets = run();
    expect(offsets).toEqual(run());
    for (const { x, y } of offsets) expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
  });

  it('stays still with reduced motion', () => {
    const model = new ShakeModel();
    model.tick(/** @type {any} */ ([bomb, splat(6)]), true);
    expect(model.strength()).toBe(0);
  });
});
