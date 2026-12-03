import { asset } from '../assets/manifest.js';
import { VIEW } from '../config/view.js';

/** Reactions that hold their last frame for good, once played. */
const FINAL = new Set(['win', 'lose']);

/**
 * The end-of-match reactions for Kit and the rival: the winner plays win, the loser lose. On a draw,
 * and when Endless tops out (no outcome), Kit plays lose; with no win art for a draw, so does the rival.
 * @param {'win' | 'loss' | 'draw' | null | undefined} outcome the player's
 * @returns {['win' | 'lose', 'win' | 'lose']}
 */
export function endReactions(outcome) {
  if (outcome === 'win') return ['win', 'lose'];
  if (outcome === 'loss') return ['lose', 'win'];
  return ['lose', 'lose'];
}

/**
 * One character's portrait: an idle loop, and a reaction to its side's events. Pure and counted in
 * ticks, so it freezes while no ticks run and never changes the match.
 */
export default class PortraitModel {
  /** @param {string} character 'player' or 'rival1' to 'rival5' */
  constructor(character) {
    this.character = character;
    this.ticks = 0;
    /** @type {{anim: string, start: number} | null} */
    this.reaction = null;
  }

  /** True once a win or lose has started: nothing replaces it. */
  get ended() {
    return this.reaction !== null && FINAL.has(this.reaction.anim);
  }

  /**
   * Runs one tick of this side's events: sending gunk plays attack, gunk landing plays hurt.
   * @param {import('../core/engine.js').Event[]} events
   */
  tick(events = []) {
    this.ticks++;
    if (this.ended) return;
    for (const event of events) {
      if (event.type === 'attack' && event.sent > 0) this.play('attack');
      else if (event.type === 'drop') this.play('hurt');
    }
  }

  /** Starts a reaction now, replacing one still playing. @param {string} anim */
  play(anim) {
    if (this.ended) return;
    this.reaction = { anim, start: this.ticks };
  }

  /** @returns {{key: string, frame: number, anim: string}} */
  draw() {
    const { character, reaction, ticks } = this;
    if (reaction) {
      const { anim, start } = reaction;
      const key = `char_${character}_${anim}`;
      const { frames } = asset(key);
      const age = ticks - start;
      const frameTicks = VIEW.portraitFrameTicks[anim];
      if (FINAL.has(anim) || age < frames * frameTicks + VIEW.portraitHoldTicks) {
        return { key, frame: Math.min(Math.floor(age / frameTicks), frames - 1), anim };
      }
    }
    const key = `char_${character}_idle`;
    const frame = Math.floor(ticks / VIEW.portraitFrameTicks.idle) % asset(key).frames;
    return { key, frame, anim: 'idle' };
  }
}
