import { describe, expect, it } from 'vitest';
import { createMood, flattenWeights, lapGap, moodPace, moodProfile, nextPair } from '../../src/ai/mood.js';
import { createRival, flipMood, rivalInput, validateRivals } from '../../src/ai/rival.js';
import { createSparring, sparringInput } from '../../src/ai/sparring.js';
import { RIVALS } from '../../src/config/rivals.js';
import { createVersus, stepVersus } from '../../src/core/versus.js';

/** The pairs (1-based) on which a mood is inspired, over its first `pairs` pairs. */
function schedule(profile, seed, pairs, lap = 1) {
  const mood = createMood(profile, seed, { lap });
  const inspired = [];
  for (let n = 1; n <= pairs; n++) {
    nextPair(mood, profile);
    if (mood.inspired) inspired.push(n);
  }
  return inspired;
}

/** The lengths of each slump (pairs in a row not inspired) before the last, over `pairs` pairs. */
function slumps(profile, seed, pairs, lap) {
  const mood = createMood(profile, seed, { lap });
  const lengths = [];
  let run = 0;
  for (let n = 0; n < pairs; n++) {
    nextPair(mood, profile);
    if (mood.inspired) {
      if (run > 0) lengths.push(run);
      run = 0;
    } else run++;
  }
  return lengths;
}

describe('rival moods', () => {
  it('starts every match in a slump', () => {
    for (const profile of RIVALS) {
      const bot = createRival(profile.id, 9);
      expect(bot.inspired).toBe(false);
      expect(schedule(profile, 9, 1)).toEqual([]);
    }
  });

  it('gives the same bouts for the same seed', () => {
    expect(schedule(RIVALS[2], 42, 120)).toEqual(schedule(RIVALS[2], 42, 120));
  });

  it('varies the first bout across seeds, within the profile ranges', () => {
    for (const profile of RIVALS) {
      const firsts = new Set();
      for (let seed = 0; seed < 200; seed++) {
        const first = schedule(profile, seed, 60)[0];
        firsts.add(first);
        const [min, max] = profile.mood.gap;
        expect(first).toBeGreaterThan(min);
        expect(first).toBeLessThanOrEqual(max + 1);
      }
      expect(firsts.size).toBeGreaterThan(1);
    }
  });

  it('keeps each bout within its range', () => {
    const profile = RIVALS[4];
    const mood = createMood(profile, 3);
    let run = 0;
    for (let n = 0; n < 300; n++) {
      nextPair(mood, profile);
      if (mood.inspired) run++;
      else if (run > 0) {
        expect(run).toBeGreaterThanOrEqual(profile.mood.bout[0]);
        expect(run).toBeLessThanOrEqual(profile.mood.bout[1]);
        run = 0;
      }
    }
  });

  it('shortens slumps in later laps, never below one pair', () => {
    for (const profile of RIVALS) {
      const lap1 = slumps(profile, 5, 200, 1);
      const lap2 = slumps(profile, 5, 200, 2);
      const sum = (list) => list.slice(0, 5).reduce((a, b) => a + b, 0);
      expect(sum(lap2)).toBeLessThan(sum(lap1));
      expect(Math.min(...slumps(profile, 5, 200, 99))).toBeGreaterThanOrEqual(1);
    }
    expect(lapGap(10, 1, 15)).toBe(10);
    expect(lapGap(10, 2, 15)).toBe(8);
    expect(lapGap(10, 99, 15)).toBe(1);
  });

  it('a pinned mood never changes', () => {
    const profile = RIVALS[0];
    for (const pinned of /** @type {const} */ (['slump', 'inspired'])) {
      const mood = createMood(profile, 1, { pinned });
      for (let n = 0; n < 100; n++) {
        nextPair(mood, profile);
        expect(mood.inspired).toBe(pinned === 'inspired');
      }
    }
  });

  it('weakens the profile in a slump and leaves it whole when inspired', () => {
    for (const profile of RIVALS) {
      expect(moodProfile(profile, true)).toBe(profile);
      const slump = moodProfile(profile, false);
      expect(slump.lookahead).toBeLessThanOrEqual(profile.lookahead);
      expect(slump.fire.at).toBeLessThanOrEqual(profile.fire.at);
      expect(slump.pickWeights.reduce((a, b) => a + b, 0)).toBe(100);
      expect(slump.pickWeights[0]).toBeLessThanOrEqual(profile.pickWeights[0]);
      expect(moodPace(10, profile, false)).toBeGreaterThanOrEqual(10);
      expect(moodPace(10, profile, true)).toBe(10);
    }
    expect(flattenWeights([55, 25, 12, 8], 100)).toEqual([25, 25, 25, 25]);
    expect(flattenWeights([55, 25, 12, 8], 0)).toEqual([55, 25, 12, 8]);
    expect(flattenWeights([85, 15], 50)).toEqual([68, 32]);
  });

  it('paces a slumped pair slower', () => {
    const slump = createRival('rival2', 4, { mood: 'slump' });
    const inspired = createRival('rival2', 4, { mood: 'inspired' });
    expect(slump.lapDropDelay).toBe(inspired.lapDropDelay);
    expect(slump.dropDelay).toBe(moodPace(slump.lapDropDelay, slump.profile, false));
    expect(slump.actEvery).toBeGreaterThan(inspired.actEvery);
  });

  it('changes mood only as a new pair spawns', { timeout: 60000 }, () => {
    const match = createVersus(13);
    const bot = createRival('rival5', 13);
    const sparring = createSparring();
    let flips = 0;
    let last = { inspired: bot.inspired, pairs: -1 };
    while (match.outcome === null && match.tick < 20000) {
      const input = rivalInput(bot, match.boards[1], match.boards[0]);
      if (bot.inspired !== last.inspired) {
        expect(bot.pairs).not.toBe(last.pairs);
        flips++;
      }
      last = { inspired: bot.inspired, pairs: bot.pairs };
      stepVersus(match, sparringInput(sparring, match.boards[0]), input);
    }
    expect(flips).toBeGreaterThan(0);
  });

  it('the debug flip ends a slump from the next pair', () => {
    const profile = RIVALS[0];
    const bot = createRival(profile.id, 2);
    flipMood(bot);
    expect(bot.inspired).toBe(false);
    nextPair(bot.mood, profile);
    expect(bot.mood.inspired).toBe(true);
  });

  it('rejects mood settings out of bounds, naming the rival', () => {
    const base = RIVALS[2];
    const bad = (mood) => () => validateRivals([{ ...base, mood: { ...base.mood, ...mood } }]);
    expect(bad({ gap: [3, 1] })).toThrow(/rival3/);
    expect(bad({ bout: [0, 2] })).toThrow(/rival3.*at least one pair/);
    expect(bad({ slump: { ...base.mood.slump, pacePercent: -10 } })).toThrow(/rival3/);
    expect(bad({ slump: { ...base.mood.slump, lookahead: base.lookahead + 1 } })).toThrow(/rival3/);
    expect(bad({ slump: { ...base.mood.slump, fireAt: base.fire.at + 1 } })).toThrow(/rival3/);
    expect(bad({ slump: { ...base.mood.slump, flattenPercent: 120 } })).toThrow(/rival3/);
  });
});
