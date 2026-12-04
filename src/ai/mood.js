import { nextInt, seedRng } from '../core/rng.js';

// A rival's mood (SA-15): it plays most of a match in a slump, its profile weakened by its slump
// settings, with bouts of inspiration in which it plays its full profile. Bouts follow a schedule drawn
// from the rival's own mood stream, counted in pairs it spawns, so the same bot seed always gives the
// same bouts and nothing reads the clock or the boards. The mood stream is separate from the rival's
// main stream, so retuning moods doesn't change its persona or picks.

/** @typedef {(typeof import('../config/rivals.js').RIVALS)[number]} Profile */

/**
 * @typedef {object} Mood
 * @property {number} rng the mood stream
 * @property {boolean} inspired
 * @property {number} left pairs left in the current slump or bout, the pair being played included
 * @property {number} lap
 * @property {'slump' | 'inspired' | null} pinned a test's fixed mood, which never changes
 * @property {number} pairs pairs spawned so far
 * @property {number} inspiredPairs of them, pairs played inspired
 */

/** Mixed into the bot seed for the mood stream. */
const MOOD_SALT = 0x6d6f6f64;

/**
 * Draws from an inclusive [min, max] range.
 * @param {number} rng
 * @param {number[]} range
 */
function within(rng, range) {
  const [min, max] = range;
  const draw = nextInt(rng, max - min + 1);
  return { rng: draw.rng, value: min + draw.value };
}

/**
 * A slump's length in a lap: the profile's draw shrunk by lapGapPercent per lap after the first,
 * never below one pair.
 * @param {number} pairs the lap 1 length
 * @param {number} lap from 1
 * @param {number} lapGapPercent
 */
export function lapGap(pairs, lap, lapGapPercent) {
  const percent = Math.max(0, 100 - lapGapPercent * (lap - 1));
  return Math.max(1, Math.floor((pairs * percent) / 100));
}

/**
 * A rival's mood at the start of a match: in a slump, with the first slump's length drawn.
 * @param {Profile} profile
 * @param {number} seed the rival's seed (bot seed mixed with its id)
 * @param {{lap?: number, pinned?: 'slump' | 'inspired' | null}} [options]
 * @returns {Mood}
 */
export function createMood(profile, seed, { lap = 1, pinned = null } = {}) {
  const draw = within(seedRng((seed ^ MOOD_SALT) >>> 0), profile.mood.gap);
  return {
    rng: draw.rng,
    inspired: pinned === 'inspired',
    left: lapGap(draw.value, lap, profile.mood.lapGapPercent),
    lap,
    pinned,
    pairs: 0,
    inspiredPairs: 0,
  };
}

/**
 * Moves the mood on by one pair: call it as each of the rival's pairs spawns, before planning it. When
 * the current slump or bout has run out, the mood flips and the next length is drawn.
 * @param {Mood} mood
 * @param {Profile} profile
 */
export function nextPair(mood, profile) {
  if (mood.pinned === null) {
    if (mood.left <= 0) {
      mood.inspired = !mood.inspired;
      const draw = within(mood.rng, mood.inspired ? profile.mood.bout : profile.mood.gap);
      mood.rng = draw.rng;
      mood.left = mood.inspired ? draw.value : lapGap(draw.value, mood.lap, profile.mood.lapGapPercent);
    }
    mood.left--;
  }
  mood.pairs++;
  if (mood.inspired) mood.inspiredPairs++;
}

/**
 * Ends the current slump or bout from the next pair (the debug key): the next pair flips the mood.
 * @param {Mood} mood
 */
export function flipNext(mood) {
  mood.left = 0;
}

/** A percentage of a non-negative integer, rounded down. */
const percentOf = (value, percent) => Math.floor((value * percent) / 100);

/** More ranks than a pair has placements: a blunder's rank is drawn below this, and the planner clamps it. */
export const ANY_RANK = 24;

/**
 * The share of pairs, out of 100, a rival in its mood plays a random move that doesn't top it out.
 * @param {Profile} profile
 * @param {boolean} inspired
 */
export function blunderPercent(profile, inspired) {
  return inspired ? 0 : profile.mood.slump.blunderPercent;
}

/**
 * Pick weights moved toward an even spread by `flatten` percent, still adding up to 100: the slump
 * settles for weaker moves more often.
 * @param {number[]} weights
 * @param {number} flatten 0 to 100
 */
export function flattenWeights(weights, flatten) {
  const n = weights.length;
  // w + (100 / n - w) * flatten / 100, kept in integers.
  const flat = weights.map((w) => Math.floor((w * n * 100 + (100 - w * n) * flatten) / (n * 100)));
  flat[0] += 100 - flat.reduce((sum, w) => sum + w, 0);
  return flat;
}

/**
 * The profile a rival plans with in its mood: its full profile when inspired, else weakened by its
 * slump settings (flatter picks, capped lookahead, shorter chains held out for).
 * @param {Profile} profile
 * @param {boolean} inspired
 * @returns {Profile}
 */
export function moodProfile(profile, inspired) {
  if (inspired) return profile;
  const { slump } = profile.mood;
  return {
    ...profile,
    lookahead: Math.min(profile.lookahead, slump.lookahead),
    pickWeights: flattenWeights(profile.pickWeights, slump.flattenPercent),
    fire: { ...profile.fire, at: Math.min(profile.fire.at, slump.fireAt) },
  };
}

/**
 * A pace value in the mood: lengthened by the slump's pace percent in a slump.
 * @param {number} ticks the lap's value
 * @param {Profile} profile
 * @param {boolean} inspired
 */
export function moodPace(ticks, profile, inspired) {
  return inspired ? ticks : ticks + percentOf(ticks, profile.mood.slump.pacePercent);
}

/** The slump settings and the gap and bout ranges a profile needs. */
export function validateMood(rival, fail) {
  const { mood } = rival;
  if (!mood || !mood.slump) fail('needs mood and mood.slump');
  const natural = (v) => Number.isInteger(v) && v >= 0;
  for (const key of ['gap', 'bout']) {
    const range = mood[key];
    const ok = Array.isArray(range) && range.length === 2 && range.every(Number.isInteger) && range[0] <= range[1];
    if (!ok) fail(`mood.${key} must be [min, max] integers with min <= max`);
    if (range[0] < 1) fail(`mood.${key} must be at least one pair`);
  }
  if (!natural(mood.lapGapPercent)) fail('mood.lapGapPercent must be an integer, 0 or more');
  const { pacePercent, flattenPercent, blunderPercent, lookahead, fireAt } = mood.slump;
  if (!natural(pacePercent)) fail('mood.slump.pacePercent must be an integer, 0 or more (a slump is never faster)');
  if (!natural(flattenPercent) || flattenPercent > 100) fail('mood.slump.flattenPercent must be 0 to 100');
  if (!natural(blunderPercent) || blunderPercent > 100) fail('mood.slump.blunderPercent must be 0 to 100');
  if (!Number.isInteger(lookahead) || lookahead < 1 || lookahead > rival.lookahead)
    fail('mood.slump.lookahead must be 1 to the profile lookahead');
  if (!Number.isInteger(fireAt) || fireAt < 1 || fireAt > rival.fire.at)
    fail('mood.slump.fireAt must be 1 to the profile fire.at');
}
