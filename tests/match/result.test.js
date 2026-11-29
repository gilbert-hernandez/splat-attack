import { describe, expect, it } from 'vitest';
import { RULES } from '../../src/config/rules.js';
import { createState } from '../../src/core/engine.js';
import { resultModel } from '../../src/match/result.js';
import { formatScore } from '../../src/match/stats.js';
import { createRun, finishMatch } from '../../src/run/run.js';

/** Finishes the run's next match with a known board score; returns what the result scene gets. */
function play(run, outcome, { score = 1000, gunk = 0, ticks = 3600, longestChain = 2, saved = null } = {}) {
  const board = createState(1);
  board.score = score + (outcome === null ? 0 : gunk * RULES.bonus.gunkPoints);
  const entry = finishMatch(run, { board, outcome, ticks, inputs: [[0, ticks]], longestChain, gunk });
  const stats = { score: board.score, level: 3, pairs: 40, longestChain, ticks, gunkSent: gunk, outcome };
  return { run, entry, saved, stats };
}

const value = (rows, label) => rows.find((r) => r.label === label)?.value;
const parse = (text) => Number(text.replaceAll(',', ''));

/** The breakdown rows (without RUN SO FAR) must add up to the total. */
function expectAddsUp(model) {
  const parts = model.breakdown.filter((r) => r.label !== 'RUN SO FAR').map((r) => parse(r.value));
  expect(parts.reduce((a, b) => a + b, 0)).toBe(parse(model.total.value));
}

describe('after a Ladder win', () => {
  it('breaks down the match, shows the run so far and names the next rival', () => {
    const run = createRun('ladder', 7);
    play(run, 'win');
    const model = resultModel(play(run, 'win', { score: 1800, gunk: 4, ticks: 600 }));
    const entry = run.matches[1];
    expect(model.heading).toBe('WIN');
    expect(model.subheading).toBe('WIN · L1 · RIVAL 2 · RUSHER');
    expect(model.total).toEqual({ label: 'MATCH', value: formatScore(entry.points + entry.gunkPoints + entry.bonus.speed + entry.bonus.clean) }); // prettier-ignore
    expect(value(model.breakdown, 'SPLATS')).toBe(formatScore(entry.points));
    expect(value(model.breakdown, 'GUNK')).toBe(formatScore(4 * RULES.bonus.gunkPoints));
    expect(value(model.breakdown, 'SPEED BONUS')).toBe(formatScore(entry.bonus.speed));
    expect(value(model.breakdown, 'CLEAN BONUS')).toBe(formatScore(entry.bonus.clean));
    expect(value(model.breakdown, 'RUN SO FAR')).toBe(formatScore(run.score));
    expect(model.next).toBe('NEXT: L1 · RIVAL 3 · PAINTER');
    expect(model.action).toBe('next');
    expect(model.best).toBeNull();
    expectAddsUp(model);
  });

  it('shows the match stats', () => {
    const run = createRun('ladder', 7);
    const model = resultModel(play(run, 'win', { gunk: 5, ticks: 3660, longestChain: 4 }));
    expect(model.stats).toEqual([
      { label: 'LEVEL', value: '3' },
      { label: 'PAIRS', value: '40' },
      { label: 'LONGEST CHAIN', value: '4' },
      { label: 'GUNK SENT', value: '5' },
      { label: 'TIME', value: '1:01' },
    ]);
  });

  it('says when a new lap starts', () => {
    const run = createRun('ladder', 7);
    for (let i = 0; i < 4; i++) play(run, 'win');
    const model = resultModel(play(run, 'win'));
    expect(model.next).toBe('NEW LAP! L2 · RIVAL 1 · ROOKIE');
  });

  it('uses short rival names in the short format', () => {
    const run = createRun('ladder', 7);
    const model = resultModel(play(run, 'win'), 'short');
    expect(model.subheading).toBe('WIN · L1 #1 ROOKIE');
    expect(model.next).toBe('NEXT: L1 #2 RUSHER');
  });
});

describe('when a Ladder run ends', () => {
  it('sums the whole run, counts rivals beaten and shows the best', () => {
    const run = createRun('ladder', 7);
    play(run, 'win', { score: 1000, gunk: 2, longestChain: 5 });
    play(run, 'win', { score: 2000, gunk: 1, ticks: 600 });
    const model = resultModel(play(run, 'loss', { score: 500, gunk: 3, saved: { best: { score: 99999 }, isNew: false } })); // prettier-ignore
    expect(model.heading).toBe('RUN OVER');
    expect(model.subheading).toBe('LOSS · L1 · RIVAL 3 · PAINTER');
    expect(model.total).toEqual({ label: 'RUN', value: formatScore(run.score) });
    expect(value(model.breakdown, 'GUNK')).toBe(formatScore(6 * RULES.bonus.gunkPoints));
    expect(value(model.breakdown, 'RUN SO FAR')).toBeUndefined();
    expect(value(model.stats, 'LONGEST CHAIN')).toBe('5');
    expect(value(model.stats, 'GUNK SENT')).toBe('6');
    expect(value(model.stats, 'TIME')).toBe('2:10');
    expect(value(model.stats, 'RIVALS BEATEN')).toBe('2');
    expect(value(model.stats, 'REACHED')).toBe('L1 #3');
    expect(model.best).toEqual({ label: 'BEST', value: '99,999' });
    expect(model.next).toBeNull();
    expect(model.action).toBe('again');
    expectAddsUp(model);
  });

  it('counts rivals beaten across laps', () => {
    const run = createRun('ladder', 7);
    for (let i = 0; i < 7; i++) play(run, 'win', { ticks: 600 });
    const model = resultModel(play(run, 'draw'));
    expect(model.heading).toBe('RUN OVER');
    expect(value(model.stats, 'RIVALS BEATEN')).toBe('7');
    expect(value(model.stats, 'REACHED')).toBe('L2 #3');
    expectAddsUp(model);
  });

  it('shows NEW BEST, or no best', () => {
    const run = createRun('ladder', 7);
    const isNew = resultModel(play(run, 'loss', { saved: { best: { score: 1000 }, isNew: true } }));
    expect(isNew.best).toEqual({ label: 'NEW BEST', value: formatScore(run.score) });
    const other = createRun('ladder', 8);
    expect(resultModel(play(other, 'loss')).best).toEqual({ label: 'BEST', value: '–' });
  });
});

describe('Endless', () => {
  it('shows GAME OVER, the score as splats, no gunk rows and the best', () => {
    const run = createRun('endless', 7);
    const model = resultModel(play(run, null, { score: 5000, saved: { best: { score: 5000 }, isNew: true } }));
    expect(model.heading).toBe('GAME OVER');
    expect(model.subheading).toBe('ENDLESS');
    expect(model.total).toEqual({ label: 'SCORE', value: '5,000' });
    expect(model.breakdown).toEqual([{ label: 'SPLATS', value: '5,000' }]);
    expect(value(model.stats, 'GUNK SENT')).toBeUndefined();
    expect(model.best).toEqual({ label: 'NEW BEST', value: '5,000' });
    expect(model.action).toBe('again');
    expectAddsUp(model);
  });
});
