import { describe, expect, it } from 'vitest';
import { createRival, rivalInput } from '../../src/ai/rival.js';
import { createSparring, sparringInput } from '../../src/ai/sparring.js';
import { rulesHint } from '../../scripts/replayResult.js';
import { RULES_VERSION } from '../../src/config/rules.js';
import { createVersus, stepVersus } from '../../src/core/versus.js';

// The SA-10 rivals, pinned: with their variety off (`plain`), each rival must play exactly as it did
// before SA-11, move for move. The variety checks in `npm run sim -- --variety` compare against this
// baseline. The hashes were recorded on the SA-10 code, and re-pinned at rulesVersion 1 (SA-12),
// whose overtime changes the three matches that last past it, and which gave rival1 the sparring
// pace and an earlier Rinse.

const PINNED_RULES = 1;

const SEED = 7;
const MAX_TICKS = 36000;

const PINNED = {
  rival1: '15456:6c59806c',
  rival2: '16938:82deebc4',
  rival3: '13186:57dc0af',
  rival4: '4990:f8225d0f',
  rival5: '3011:4ebe003c',
};

/** A hash of every tick's input for a plain rival's whole match against the sparring rival. */
function baselineHash(id) {
  const match = createVersus(SEED);
  const bot = createRival(id, SEED, { plain: true });
  const sparring = createSparring();
  let hash = 0x811c9dc5;
  while (match.outcome === null && match.tick < MAX_TICKS) {
    const input = rivalInput(bot, match.boards[1], match.boards[0]);
    hash = Math.imul(hash ^ input, 0x01000193) >>> 0;
    stepVersus(match, sparringInput(sparring, match.boards[0]), input);
  }
  return `${match.tick}:${hash.toString(16)}`;
}

describe('plain rivals play as in SA-10', () => {
  it.each(Object.keys(PINNED))('%s', { timeout: 120000 }, (id) => {
    const hint = rulesHint(PINNED_RULES, RULES_VERSION).replace('run: npm run replays', 're-pin these hashes');
    expect(baselineHash(id), hint).toBe(PINNED[id]);
  });
});
