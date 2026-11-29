import { describe, expect, it } from 'vitest';
import ChainModel from '../../src/view/chainModel.js';

/** @param {number} chain @returns {import('../../src/core/engine.js').Event} */
const splat = (chain) => ({ type: 'splat', chain, groups: [], points: 0 });
/** @param {number} chain @returns {import('../../src/core/engine.js').Event} */
const end = (chain) => ({ type: 'chainEnd', chain, points: 0 });

describe('chain readout', () => {
  it('shows nothing for a single splat', () => {
    const model = new ChainModel(10);
    model.tick([splat(1)]);
    model.tick([end(1)]);
    expect(model.shown).toBe(0);
  });

  it('shows from the second step and follows each step', () => {
    const model = new ChainModel(10);
    model.tick([splat(1)]);
    expect(model.shown).toBe(0);
    model.tick([splat(2)]);
    expect(model.shown).toBe(2);
    model.tick([]);
    model.tick([splat(3)]);
    expect(model.shown).toBe(3);
  });

  it('stays for the hold after the chain ends, then hides', () => {
    const model = new ChainModel(10);
    model.tick([splat(2)]);
    model.tick([end(2)]);
    for (let i = 0; i < 9; i++) {
      model.tick([]);
      expect(model.shown, `tick ${i}`).toBe(2);
    }
    model.tick([]);
    expect(model.shown).toBe(0);
  });

  it('only moves when ticks run, so a pause freezes it', () => {
    const model = new ChainModel(10);
    model.tick([splat(3)]);
    model.tick([end(3)]);
    model.tick([]);
    // No ticks while paused: nothing to call. The hold resumes where it was.
    expect(model).toMatchObject({ shown: 3, hold: 9 });
  });

  it('hides an old chain when a new one starts with one step', () => {
    const model = new ChainModel(10);
    model.tick([splat(2)]);
    model.tick([end(2)]);
    model.tick([splat(1)]);
    expect(model.shown).toBe(0);
  });

  it('resets for a new match', () => {
    const model = new ChainModel(10);
    model.tick([splat(4)]);
    model.reset();
    expect(model).toMatchObject({ shown: 0, hold: -1 });
  });
});
