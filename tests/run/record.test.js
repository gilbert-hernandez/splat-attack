import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../../src/config/rules.js';
import { createState } from '../../src/core/engine.js';
import { RECORD_FORMAT, runRecord, validateRecord } from '../../src/run/record.js';
import { createRun, finishMatch, markEdited, quitRun } from '../../src/run/run.js';

function result(outcome) {
  const board = createState(1);
  board.score = 400;
  return {
    board,
    outcome,
    ticks: 600,
    inputs: [
      [16, 590],
      [0, 10],
    ],
    longestChain: 1,
    gunk: 0,
  };
}

function ladderRecord() {
  const run = createRun('ladder', 99);
  finishMatch(run, result('win'));
  finishMatch(run, result('win'));
  finishMatch(run, result('loss'));
  return runRecord(run, '0.1.11');
}

describe('run record', () => {
  it('holds the run as JSON data and survives a round trip', () => {
    const record = ladderRecord();
    expect(record).toMatchObject({
      format: RECORD_FORMAT,
      gameVersion: '0.1.11',
      rulesVersion: RULES_VERSION,
      mode: 'ladder',
      seed: 99,
      end: 'loss',
      stats: { matches: 3, laps: 1 },
    });
    expect(record.matches.map((m) => m.rival)).toEqual([1, 2, 3]);
    const copy = JSON.parse(JSON.stringify(record));
    expect(copy).toEqual(record);
    expect(() => validateRecord(copy)).not.toThrow();
  });

  it('holds nothing about the player but inputs', () => {
    const text = JSON.stringify(ladderRecord());
    for (const word of ['name', 'email', 'user', 'account', 'rivalInputs']) expect(text).not.toContain(word);
  });

  it('is not made for an edited run or before the end', () => {
    const run = createRun('ladder', 1);
    expect(() => runRecord(run, 'x')).toThrow('not over');
    markEdited(run);
    finishMatch(run, result('loss'));
    expect(runRecord(run, 'x')).toBeNull();
  });

  it('records a quit Ladder run and an Endless run', () => {
    const quit = createRun('ladder', 5);
    finishMatch(quit, result('win'));
    quitRun(quit);
    expect(() => validateRecord(runRecord(quit, 'x'))).not.toThrow();
    const endless = createRun('endless', 5);
    finishMatch(endless, result(null));
    expect(() => validateRecord(runRecord(endless, 'x'))).not.toThrow();
    const leftEndless = createRun('endless', 5);
    quitRun(leftEndless);
    expect(() => validateRecord(runRecord(leftEndless, 'x'))).not.toThrow();
  });

  /** @type {[string, (r: any) => any][]} */
  const edits = [
    ['not an object', () => null],
    ['format', (r) => ({ ...r, format: 'other' })],
    ['seed', (r) => ({ ...r, seed: -1 })],
    ['seed', (r) => { delete r.seed; return r; }], // prettier-ignore
    ['unknown mode', (r) => ({ ...r, mode: 'story' })],
    ["can't end as", (r) => ({ ...r, end: 'topout' })],
    ['invalid mask', (r) => { r.matches[0].inputs[0][0] = 128; return r; }], // prettier-ignore
    ['invalid tick count', (r) => { r.matches[0].inputs[0][1] = 0; return r; }], // prettier-ignore
    ['must be a win', (r) => { r.matches[1].outcome = 'loss'; return r; }], // prettier-ignore
    ['must be a loss', (r) => { r.matches[2].outcome = 'draw'; return r; }], // prettier-ignore
    ['no rival', (r) => { r.matches[0].rival = 6; return r; }], // prettier-ignore
    ['one match', (r) => ({ ...r, mode: 'endless', end: 'topout' })],
    ['score', (r) => ({ ...r, score: 1.5 })],
  ];
  it.each(edits)('rejects a record with a bad %s', (message, edit) => {
    expect(() => validateRecord(edit(structuredClone(ladderRecord())))).toThrow(message);
  });
});
