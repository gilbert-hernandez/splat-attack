import { CLOCK } from '../config/input.js';
import { levelAt } from '../core/level.js';
import { createTally, tallyEvents } from '../run/run.js';

/**
 * @typedef {object} Stats
 * @property {number} score
 * @property {number} level
 * @property {number} pairs
 * @property {number} longestChain
 * @property {number} ticks
 * @property {number} gunkSent all gunk the player's attacks made, cancelled gunk included
 * @property {import('../core/versus.js').Outcome} outcome null when solo
 */

/** Follows a match's events for what the state doesn't keep. */
export default class MatchStats {
  constructor() {
    this.tally = createTally();
  }

  /** The longest chain so far. */
  get longestChain() {
    return this.tally.longestChain;
  }

  /** All gunk the player's attacks made so far, cancelled included. */
  get gunkSent() {
    return this.tally.gunk;
  }

  /** @param {import('../core/engine.js').Event[]} events one tick's events */
  add(events) {
    tallyEvents(this.tally, events);
  }

  /**
   * @param {import('../core/engine.js').State} state the player's board
   * @param {import('../core/versus.js').Outcome} [outcome]
   * @returns {Stats}
   */
  summary({ score, pairs, tick, startLevel }, outcome = null) {
    const { longestChain, gunkSent } = this;
    return { score, level: levelAt(pairs, startLevel), pairs, longestChain, ticks: tick, gunkSent, outcome };
  }
}

/** Ticks as m:ss. */
export function formatTime(ticks) {
  const seconds = Math.floor(ticks / CLOCK.ticksPerSecond);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * A score with its digits grouped in threes by commas: 12,340. Written by hand, so every locale (and
 * Node) shows the same text.
 * @param {number} score
 */
export function formatScore(score) {
  const sign = score < 0 ? '-' : '';
  return sign + String(Math.abs(Math.trunc(score))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
