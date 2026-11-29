import { describe, expect, it } from 'vitest';
import { nextRivalLabel, rivalLabel } from '../../src/match/ladder.js';
import { createRun, finishMatch } from '../../src/run/run.js';
import { createState } from '../../src/core/engine.js';

/** Finishes the run's next match with this outcome and returns its entry. */
function play(run, outcome) {
  return finishMatch(run, { board: createState(1), outcome, ticks: 600, inputs: [[0, 600]], longestChain: 1, gunk: 0 });
}

describe('rival label', () => {
  it('labels a rival by lap, number and style', () => {
    expect(rivalLabel(3)).toBe('L1 · RIVAL 3 · PAINTER');
    expect(rivalLabel(4, 'short')).toBe('L1 #4 BUILDER');
    expect(rivalLabel(5, 'long', 12)).toBe('L12 · RIVAL 5 · ACE');
  });
});

describe('next rival', () => {
  it('names the next rival of the same lap', () => {
    const run = createRun('ladder', 5);
    play(run, 'win');
    const entry = play(run, 'win');
    expect(nextRivalLabel(run, entry)).toEqual({ label: 'L1 · RIVAL 3 · PAINTER', newLap: false });
    expect(nextRivalLabel(run, entry, 'short')).toEqual({ label: 'L1 #3 PAINTER', newLap: false });
  });

  it('says when beating the last rival starts the next lap', () => {
    const run = createRun('ladder', 5);
    let entry;
    for (let i = 0; i < 5; i++) entry = play(run, 'win');
    expect(nextRivalLabel(run, entry)).toEqual({ label: 'L2 · RIVAL 1 · ROOKIE', newLap: true });
  });

  it('is null once the run is over, and in Endless', () => {
    const run = createRun('ladder', 5);
    expect(nextRivalLabel(run, play(run, 'loss'))).toBeNull();
    const endless = createRun('endless', 5);
    expect(nextRivalLabel(endless, play(endless, null))).toBeNull();
  });
});
