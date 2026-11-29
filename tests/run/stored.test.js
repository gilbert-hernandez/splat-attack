import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rulesHint } from '../../scripts/replayResult.js';
import { RULES_VERSION } from '../../src/config/rules.js';
import { verifyRecord } from '../../src/run/verify.js';

// The stored Ladder run: a bot player against the CPU rivals, so a change to scoring or to the
// rivals fails here unless rulesVersion was raised (then `npm run replays` remakes it).

const { rulesVersion, record } = JSON.parse(readFileSync(new URL('../core/runs/ladder.json', import.meta.url), 'utf8'));

describe('stored Ladder run', () => {
  it('was made with the current rules version', () => {
    if (rulesVersion !== RULES_VERSION) throw new Error(`runs/ladder.json: ${rulesHint(rulesVersion, RULES_VERSION)}`);
  });

  it('covers CPU rivals, a win and a loss', () => {
    const outcomes = record.matches.map((m) => m.outcome);
    expect(record.matches.length).toBeGreaterThanOrEqual(2);
    expect(outcomes).toContain('win');
    expect(record.end).toBe('loss');
  });

  it('verifies', { timeout: 60000 }, () => {
    const { ok, difference } = verifyRecord(record);
    if (!ok) throw new Error(`runs/ladder.json: ${difference}. ${rulesHint(rulesVersion, RULES_VERSION)}`);
  });
});
