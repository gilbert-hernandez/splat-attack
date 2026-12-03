import { describe, expect, it } from 'vitest';
import { VIEW } from '../../src/config/view.js';
import FxModel, { flightPoint } from '../../src/view/fxModel.js';

const RED = 1;
const PAINTS = [0xaaaaaa, 0xbbbbbb];
const cells = (...pairs) => pairs.map(([col, row]) => ({ col, row }));
/** @returns {any} */
const splat = (chain, ...groups) => ({ type: 'splat', chain, points: 0, groups });

/** Runs ticks with no events. */
const idle = (fx, n, sides = 2) => {
  for (let i = 0; i < n; i++) fx.tick(Array(sides).fill([]));
};

describe('fx model', () => {
  it('plays four bursts on a 4-group, one per cell, tinted its color', () => {
    const fx = new FxModel({ paints: PAINTS });
    fx.tick([[splat(1, { color: RED, cells: cells([0, 13], [1, 13], [2, 13], [3, 13]) })], []]);
    const shown = /** @type {any[]} */ (fx.draw());
    expect(shown).toHaveLength(4);
    expect(shown.map((e) => [e.key, e.at.col, e.at.row, e.frame, e.tint])).toEqual(
      [0, 1, 2, 3].map((col) => ['fx_burst', col + 0.5, 13.5, 0, VIEW.paintColors.red]),
    );
    expect(shown.every((e) => e.at.side === 0 && e.at.place === 'cell')).toBe(true);
  });

  it('flashes a chain only from step 2, over the mean of the step’s cells', () => {
    const fx = new FxModel({ paints: PAINTS });
    fx.tick([[splat(1, { color: RED, cells: cells([0, 13], [1, 13], [2, 13], [3, 13]) })]]);
    expect(fx.draw().filter((e) => e.key === 'fx_chain')).toEqual([]);
    fx.tick([[splat(2, { color: RED, cells: cells([0, 10], [0, 11], [2, 10], [2, 11]) })]]);
    const flash = fx.draw().filter((e) => e.key === 'fx_chain');
    expect(flash).toHaveLength(1);
    expect(flash[0]).toMatchObject({ at: { side: 0, place: 'cell', col: 1.5, row: 11 }, tint: null });
  });

  it('sends an attack only when gunk is sent in versus, from the sender to the other pending strip', () => {
    const fx = new FxModel({ paints: PAINTS });
    /** @returns {any} */
    const attack = (sent) => ({ type: 'attack', gunk: 6, cancelled: 6 - sent, sent, pending: 0 });
    fx.tick([[attack(0)], []]);
    fx.tick([[attack(3)]]);
    expect(fx.draw()).toEqual([]);
    fx.tick([[], [attack(3)]]);
    const [glob] = fx.draw();
    expect(glob).toMatchObject({
      key: 'fx_attack',
      at: { side: 1, place: 'board' },
      to: { side: 0, place: 'pending' },
      tint: PAINTS[1],
      progress: 0,
    });
  });

  it('loops the attack glob while it flies, and ends it on arrival', () => {
    const fx = new FxModel({ paints: PAINTS });
    fx.tick([[{ type: 'attack', gunk: 6, cancelled: 0, sent: 6, pending: 0 }], []]);
    const frames = [];
    for (let i = 0; i < VIEW.attackFlightTicks; i++) {
      frames.push(fx.draw()[0].frame);
      idle(fx, 1);
    }
    expect(fx.draw()).toEqual([]);
    expect(frames.slice(0, VIEW.fxFrameTicks.attack * 5)).toEqual(
      [0, 1, 2, 3, 0].flatMap((f) => Array(VIEW.fxFrameTicks.attack).fill(f)),
    );
  });

  it('points the glob the way it flies', () => {
    const left = { x: 100, y: 200 };
    const right = { x: 700, y: 100 };
    expect(flightPoint(right, left, 0)).toEqual({ x: 700, y: 100, flip: true });
    expect(flightPoint(right, left, 0.5)).toEqual({ x: 400, y: 150, flip: true });
    expect(flightPoint(left, right, 1)).toEqual({ x: 700, y: 100, flip: false });
  });

  it('splashes a Rinse on the board’s pending strip', () => {
    const fx = new FxModel({ paints: PAINTS });
    fx.tick([[], [{ type: 'rinse', removed: 4 }]]);
    expect(fx.draw()).toMatchObject([{ key: 'fx_rinse', at: { side: 1, place: 'pending' }, tint: null }]);
  });

  it('centers a Bomb on its area, tinted its color', () => {
    const fx = new FxModel({ paints: PAINTS });
    const area = [];
    for (let col = 2; col <= 4; col++) for (let row = 10; row <= 12; row++) area.push({ col, row, was: RED });
    fx.tick([[{ type: 'bomb', target: { col: 3, row: 11 }, cells: area, color: 4 }]]);
    expect(fx.draw()).toMatchObject([
      { key: 'fx_bomb', at: { side: 0, place: 'cell', col: 3.5, row: 11.5 }, tint: VIEW.paintColors.blue },
    ]);
  });

  it('plays each frame for its frame time, removes the effect after its last, and freezes without ticks', () => {
    const fx = new FxModel({ paints: PAINTS });
    fx.tick([[splat(1, { color: RED, cells: cells([0, 13]) })]]);
    const frames = [];
    while (fx.draw().length > 0) {
      frames.push(fx.draw()[0].frame);
      // Nothing moves until the next tick.
      expect(fx.draw()[0].frame).toBe(frames.at(-1));
      idle(fx, 1, 1);
    }
    expect(frames).toEqual([0, 1, 2, 3, 4, 5].flatMap((f) => Array(VIEW.fxFrameTicks.burst).fill(f)));
  });

  it('clears everything on reset', () => {
    const fx = new FxModel({ paints: PAINTS });
    fx.tick([[{ type: 'rinse', removed: 1 }], []]);
    fx.reset();
    expect(fx.draw()).toEqual([]);
  });
});
