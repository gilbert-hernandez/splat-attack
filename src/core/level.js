import { RULES } from '../config/rules.js';

// The speed ramp. It counts pairs, not time, so slow chains aren't punished.

/**
 * The level of the nth pair: the board's starting level for the first pairsPerLevel pairs, then one
 * more per pairsPerLevel pairs.
 * @param {number} pairs pairs spawned so far, including the falling one
 * @param {number} [startLevel] the board's starting level (a later Ladder lap starts higher)
 */
export function levelAt(pairs, startLevel = 1) {
  return startLevel + Math.floor(Math.max(0, pairs - 1) / RULES.pairsPerLevel);
}

/** @param {number} level */
export function fallSpeedAt(level) {
  return Math.min(RULES.maxFallSpeed, RULES.fallSpeed + RULES.fallSpeedPerLevel * (level - 1));
}
