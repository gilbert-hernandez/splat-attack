import { describe, expect, it } from 'vitest';
import { SIM } from '../../scripts/simConfig.js';
import { createNovice, noviceInput } from '../../src/ai/novice.js';
import { createRival, rivalInput } from '../../src/ai/rival.js';
import { createState, step } from '../../src/core/engine.js';
import { createVersus, stepVersus } from '../../src/core/versus.js';

const SETTINGS = SIM.novice.bot;

/** Plays the novice on the player's board against a rival; returns the outcome, ticks and both bots. */
function play(seed, rival, rivalOptions = {}, maxTicks = 36000) {
  const match = createVersus(seed);
  const novice = createNovice(seed, SETTINGS);
  const bot = createRival(rival, seed, rivalOptions);
  const inputs = [];
  while (match.outcome === null && match.tick < maxTicks) {
    const [player, board] = match.boards;
    const input = noviceInput(novice, player);
    inputs.push(input);
    stepVersus(match, input, rivalInput(bot, board, player));
  }
  return { outcome: match.outcome, ticks: match.tick, novice, inputs };
}

describe('novice bot', () => {
  it('plays about its share of pairs at random', { timeout: 60000 }, () => {
    const settings = { ...SETTINGS, mistakePercent: 25 };
    const novice = createNovice(3, settings);
    // Solo boards, a new one whenever one tops out, until it has planned 100 pairs.
    for (let seed = 1; novice.planned < 100; seed++) {
      const state = createState(seed);
      novice.pairs = -1;
      while (novice.planned < 100 && state.phase !== 'over') step(state, noviceInput(novice, state));
    }
    expect(novice.planned).toBe(100);
    expect(novice.mistakes).toBeGreaterThanOrEqual(15);
    expect(novice.mistakes).toBeLessThanOrEqual(35);
  });

  it('plays the same match twice the same way', { timeout: 60000 }, () => {
    const a = play(8, 'rival2', {}, 6000);
    const b = play(8, 'rival2', {}, 6000);
    expect(a.inputs).toEqual(b.inputs);
    expect(a.ticks).toBe(b.ticks);
  });

  it('a rival always in a slump wins less than always inspired', { timeout: 180000 }, () => {
    const wins = (mood) => {
      let won = 0;
      for (let seed = 1; seed <= 100; seed++) if (play(seed, 'rival1', { mood }).outcome === 'loss') won++;
      return won;
    };
    expect(wins('slump')).toBeLessThan(wins('inspired'));
  });
});
