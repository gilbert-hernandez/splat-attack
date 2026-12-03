import { describe, expect, it } from 'vitest';
import { ladderModel, nextRivalLabel, rivalLabel } from '../../src/match/ladder.js';
import { createRun, finishMatch } from '../../src/run/run.js';
import { createState } from '../../src/core/engine.js';

/** Finishes the run's next match with this outcome and returns its entry. */
function play(run, outcome) {
  return finishMatch(run, { board: createState(1), outcome, ticks: 600, inputs: [[0, 600]], longestChain: 1, gunk: 0 });
}

describe('rival label', () => {
  it('labels a rival by lap, number and style', () => {
    expect(rivalLabel(3)).toBe('L1 · BO · PAINTER');
    expect(rivalLabel(4, 'short')).toBe('L1 MME GLOSS');
    expect(rivalLabel(5, 'long', 12)).toBe('L12 · FOREMAN · ACE');
  });
});

describe('next rival', () => {
  it('names the next rival of the same lap', () => {
    const run = createRun('ladder', 5);
    play(run, 'win');
    const entry = play(run, 'win');
    expect(nextRivalLabel(run, entry)).toEqual({ label: 'L1 · BO · PAINTER', newLap: false });
    expect(nextRivalLabel(run, entry, 'short')).toEqual({ label: 'L1 BO', newLap: false });
  });

  it('says when beating the last rival starts the next lap', () => {
    const run = createRun('ladder', 5);
    let entry;
    for (let i = 0; i < 5; i++) entry = play(run, 'win');
    expect(nextRivalLabel(run, entry)).toEqual({ label: 'L2 · DOT · ROOKIE', newLap: true });
  });

  it('is null once the run is over, and in Endless', () => {
    const run = createRun('ladder', 5);
    expect(nextRivalLabel(run, play(run, 'loss'))).toBeNull();
    const endless = createRun('endless', 5);
    expect(nextRivalLabel(endless, play(endless, null))).toBeNull();
  });
});

describe('ladder model', () => {
  it('starts at lap 1 against rival 1 with none beaten when there is no run', () => {
    expect(ladderModel(null)).toEqual({ lap: 1, next: 1, beaten: [false, false, false, false, false] });
    expect(ladderModel(createRun('ladder', 5))).toEqual(ladderModel(null));
  });

  it('marks rivals 1 and 2 beaten after beating rival 2, with rival 3 next', () => {
    const run = createRun('ladder', 5);
    play(run, 'win');
    play(run, 'win');
    expect(ladderModel(run)).toEqual({ lap: 1, next: 3, beaten: [true, true, false, false, false] });
  });

  it('starts lap 2 with none beaten after beating rival 5', () => {
    const run = createRun('ladder', 5);
    for (let i = 0; i < 5; i++) play(run, 'win');
    expect(ladderModel(run)).toEqual({ lap: 2, next: 1, beaten: [false, false, false, false, false] });
  });
});
