import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RIVALS } from '../../src/config/rivals.js';
import { RULES } from '../../src/config/rules.js';
import { winBonus } from '../../src/core/bonus.js';
import { createState } from '../../src/core/engine.js';
import {
  createMatch,
  createRun,
  createTally,
  finishMatch,
  nextMatch,
  quitRun,
  runBreakdown,
  runStats,
  tallyEvents,
} from '../../src/run/run.js';

/** A finished match's result with a known board score. */
function result(outcome, { score = 1000, ticks = 3600, gunk = 0, longestChain = 2 } = {}) {
  const board = createState(1);
  board.score = score + gunk * RULES.bonus.gunkPoints * (outcome === null ? 0 : 1);
  return { board, outcome, ticks, inputs: [[0, ticks]], longestChain, gunk };
}

/** Wins the run's next `count` matches. */
function winMany(run, count) {
  for (let i = 0; i < count; i++) finishMatch(run, result('win'));
}

describe('Ladder run', () => {
  it('starts at lap 1 against rival 1', () => {
    const run = createRun('ladder', 42);
    expect(nextMatch(run)).toMatchObject({ index: 0, lap: 1, rival: 1, startLevel: 1 });
  });

  it('continues to the next rival after a win, carrying the score', () => {
    const run = createRun('ladder', 42);
    winMany(run, 2);
    const before = run.score;
    expect(nextMatch(run)).toMatchObject({ lap: 1, rival: 3 });
    expect(before).toBeGreaterThan(0);
    finishMatch(run, result('win'));
    expect(run.score).toBeGreaterThan(before);
  });

  it('starts the next lap after the last rival, faster', () => {
    const run = createRun('ladder', 42);
    winMany(run, RIVALS.length);
    const setup = nextMatch(run);
    expect(setup).toMatchObject({ lap: 2, rival: 1, startLevel: 1 + RULES.ladder.levelsPerLap });
    const { match, bot } = createMatch(setup);
    expect(/** @type {any} */ (match).boards.map((b) => b.startLevel)).toEqual([setup.startLevel, setup.startLevel]);
    const lap1 = createMatch({ ...setup, lap: 1, startLevel: 1 }).bot;
    expect(bot.actEvery + bot.dropDelay).toBeLessThan(lap1.actEvery + lap1.dropDelay);
  });

  it.each(['loss', 'draw'])('ends the run on a %s', (outcome) => {
    const run = createRun('ladder', 42);
    winMany(run, 2);
    finishMatch(run, result(outcome));
    expect(run.end).toBe(outcome);
    expect(() => nextMatch(run)).toThrow('over');
    expect(() => finishMatch(run, result('win'))).toThrow('over');
  });

  it('keeps only finished matches when quitting mid-match', () => {
    const run = createRun('ladder', 42);
    winMany(run, 2);
    const score = run.score;
    nextMatch(run); // the third match starts, then the player quits
    quitRun(run);
    expect(run.end).toBe('quit');
    expect(run.score).toBe(score);
    expect(run.matches).toHaveLength(2);
    quitRun(run);
    expect(run.end).toBe('quit');
  });

  it('scores a run of two wins and a loss as points plus bonuses', () => {
    const run = createRun('ladder', 42);
    const results = [result('win', { score: 900, ticks: 3000 }), result('win', { score: 1200 }), result('loss')];
    for (const r of results) finishMatch(run, r);
    const expected =
      900 + 1200 + 1000 +
      Object.values(winBonus(results[0].board, 3000, 1)).reduce((a, b) => a + b) +
      Object.values(winBonus(results[1].board, 3600, 1)).reduce((a, b) => a + b); // prettier-ignore
    expect(run.score).toBe(expected);
    expect(run.matches.map((m) => m.outcome)).toEqual(['win', 'win', 'loss']);
    expect(run.matches[2].bonus).toEqual({ speed: 0, clean: 0 });
  });

  it('pays gunk points for every gunk made, cancelled included', () => {
    const run = createRun('ladder', 42);
    const entry = finishMatch(run, result('loss', { score: 500, gunk: 3 }));
    expect(entry.gunkPoints).toBe(3 * RULES.bonus.gunkPoints);
    expect(entry.points).toBe(500);
    expect(run.score).toBe(500 + 3 * RULES.bonus.gunkPoints);
  });

  it('gives each match its own seed from the run seed', () => {
    const a = createRun('ladder', 42);
    const b = createRun('ladder', 42);
    const first = nextMatch(a).seed;
    expect(nextMatch(b).seed).toBe(first);
    finishMatch(a, result('win'));
    expect(nextMatch(a).seed).not.toBe(first);
  });

  it('totals the stats', () => {
    const run = createRun('ladder', 42);
    finishMatch(run, result('win', { ticks: 100, gunk: 2, longestChain: 4 }));
    finishMatch(run, result('loss', { ticks: 50, gunk: 1, longestChain: 3 }));
    expect(runStats(run)).toEqual({ matches: 2, laps: 1, longestChain: 4, gunkSent: 3, ticks: 150 });
  });
});

describe('Endless run', () => {
  it('is one solo match that ends on its top-out, without gunk points or bonus', () => {
    const run = createRun('endless', 7);
    const setup = nextMatch(run);
    expect(setup).toMatchObject({ rival: null, lap: 1, startLevel: 1 });
    expect(createMatch(setup).bot).toBeNull();
    const entry = finishMatch(run, result(null, { score: 777, gunk: 4 }));
    expect(entry).toMatchObject({ outcome: 'topout', points: 777, gunkPoints: 0, bonus: { speed: 0, clean: 0 } });
    expect(run).toMatchObject({ end: 'topout', score: 777 });
  });

  it('rejects outcomes from the other mode', () => {
    expect(() => finishMatch(createRun('endless', 1), result('win'))).toThrow();
    expect(() => finishMatch(createRun('ladder', 1), result(null))).toThrow();
  });
});

describe('tally', () => {
  it('follows the longest chain and all gunk made', () => {
    const tally = createTally();
    const events = (chain, gunk) =>
      /** @type {any} */ ([
        { type: 'splat', chain },
        { type: 'attack', gunk },
      ]);
    tallyEvents(tally, events(3, 4));
    tallyEvents(tally, events(1, 2));
    expect(tally).toEqual({ longestChain: 3, gunk: 6 });
  });
});

it('rejects an unknown mode or a bad seed', () => {
  expect(() => createRun(/** @type {any} */ ('story'), 1)).toThrow('mode');
  expect(() => createRun('ladder', -1)).toThrow();
});

describe('breakdown', () => {
  it('sums every match of a run of two wins and a loss', () => {
    const run = createRun('ladder', 42);
    finishMatch(run, result('win', { score: 1000, gunk: 2 }));
    finishMatch(run, result('win', { score: 2000, gunk: 1, ticks: 600 }));
    finishMatch(run, result('loss', { score: 500 }));
    const [a, b, c] = run.matches;
    const breakdown = runBreakdown(run);
    expect(breakdown).toEqual({
      points: a.points + b.points + c.points,
      gunkPoints: a.gunkPoints + b.gunkPoints + c.gunkPoints,
      speed: a.bonus.speed + b.bonus.speed,
      clean: a.bonus.clean + b.bonus.clean,
      total: run.score,
    });
    expect(breakdown.gunkPoints).toBe(3 * RULES.bonus.gunkPoints);
  });

  it('adds up to the score of the stored Ladder run', () => {
    const { record } = JSON.parse(readFileSync(new URL('../core/runs/ladder.json', import.meta.url), 'utf8'));
    expect(runBreakdown(record).total).toBe(record.score);
  });

  it('is all zero before any match', () => {
    expect(runBreakdown(createRun('endless', 1))).toEqual({ points: 0, gunkPoints: 0, speed: 0, clean: 0, total: 0 });
  });
});
