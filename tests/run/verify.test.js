import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../../src/config/rules.js';
import { playRun } from '../../src/run/play.js';
import { runRecord } from '../../src/run/record.js';
import { createRun } from '../../src/run/run.js';
import { verifyRecord } from '../../src/run/verify.js';

// The stored Ladder run: the unpaced sparring player against the CPU rivals, wins then a loss.
const honest = JSON.parse(readFileSync(new URL('../core/runs/ladder.json', import.meta.url), 'utf8')).record;
const copy = () => structuredClone(honest);

describe('verify a run record', () => {
  it('accepts a record the game made, recomputing every number', { timeout: 30000 }, () => {
    expect(honest.matches.at(-1).outcome).toBe('loss');
    const verified = verifyRecord(JSON.parse(JSON.stringify(honest)));
    expect(verified).toMatchObject({ ok: true, difference: null, score: honest.score });
    expect(verified.matches).toHaveLength(honest.matches.length);
  });

  it('rejects a raised score, naming both numbers', { timeout: 30000 }, () => {
    const record = copy();
    record.score += 1000;
    const verified = verifyRecord(record);
    expect(verified.ok).toBe(false);
    expect(verified.difference).toBe(`score is ${honest.score + 1000} in the record, but replays as ${honest.score}`);
  });

  it('rejects a raised bonus', { timeout: 30000 }, () => {
    const record = copy();
    record.matches[0].bonus.speed += 10;
    expect(verifyRecord(record).difference).toContain('match 1 speed bonus');
  });

  it('rejects changed inputs, naming the match', { timeout: 30000 }, () => {
    const record = copy();
    const ticks = record.matches[0].inputs.reduce((sum, [, t]) => sum + t, 0);
    record.matches[0].inputs = [[0, ticks]];
    const verified = verifyRecord(record);
    expect(verified.ok).toBe(false);
    expect(verified.difference).toMatch(/^match 1/);
  });

  it('rejects a quit run whose last match is unfinished', { timeout: 30000 }, () => {
    const record = copy();
    record.end = 'quit';
    const last = record.matches.length - 1;
    record.matches[last].outcome = 'win';
    record.matches[last].inputs = record.matches[last].inputs.slice(0, 5);
    expect(verifyRecord(record).difference).toBe(`match ${last + 1}: the inputs end before the match does`);
  });

  it('rejects another rules version', () => {
    const record = { ...copy(), rulesVersion: RULES_VERSION + 1 };
    const verified = verifyRecord(record);
    expect(verified.ok).toBe(false);
    expect(verified.difference).toContain(`rulesVersion ${RULES_VERSION + 1}`);
    expect(verified.difference).toContain(`this build is rulesVersion ${RULES_VERSION}`);
  });

  it('rejects a malformed record', () => {
    expect(verifyRecord({ format: 'nope' }).difference).toContain('Invalid run record');
    expect(verifyRecord(null).ok).toBe(false);
  });

  it('verifies an Endless run', { timeout: 30000 }, () => {
    const dropper = () => () => 16; // soft drop only: tops out quickly
    const record = runRecord(playRun(createRun('endless', 4), dropper), 'x');
    expect(record.matches).toHaveLength(1);
    expect(verifyRecord(record).ok).toBe(true);
  });
});
