import { AUDIO } from '../config/audio.js';
import { RULES } from '../config/rules.js';
import { levelAt } from '../core/level.js';
import { chainSemitones } from './rules.js';

/** The sound for each way a match ends: Endless always tops out ('over'), Ladder by outcome. */
const END_SOUNDS = { over: 'game-over', win: 'match-win', loss: 'match-lose', draw: 'match-draw' };

/** @typedef {'over' | 'win' | 'loss' | 'draw'} MatchEnd */

/**
 * The sounds of one match (SA-16), worked out from the match's events and the player's board after
 * each tick. It only reads, so sound can never change a match or its replay. Gameplay sounds are the
 * player's board's; the rival is heard only when its gunk comes at the player. Moves and turns have
 * no event, so the falling pair is compared with the previous tick's. No Phaser imports.
 */
export default class MatchAudio {
  /**
   * @param {Pick<import('./Sfx.js').default, 'play'>} sfx
   * @param {import('../core/engine.js').State} state the player's board as the match starts
   * @param {typeof AUDIO} [config]
   */
  constructor(sfx, state, config = AUDIO) {
    this.sfx = sfx;
    this.config = config;
    /** The falling pair at the last tick, or null. */
    this.pair = pairOf(state);
    /** The player's level at the last tick. */
    this.level = levelAt(state.pairs, state.startLevel);
    this.overtime = false;
    this.ended = false;
    /** The rival was in a bout of inspiration at the last call. */
    this.inspired = false;
  }

  /**
   * Plays `rival-inspired` as a bout of inspiration starts (SA-15). Call it every tick with the rival's
   * mood; it plays once per bout.
   * @param {boolean} inspired
   */
  rivalMood(inspired) {
    if (inspired && !this.inspired && !this.ended) this.sfx.play('rival-inspired');
    this.inspired = inspired;
  }

  /**
   * Plays one tick's sounds.
   * @param {import('../core/engine.js').State} state the player's board after the tick
   * @param {import('../core/engine.js').Event[]} events the player's events this tick
   * @param {import('../core/engine.js').Event[] | null} rivalEvents the rival's, or null in Endless
   * @param {MatchEnd | null} end how the match ended, once it has
   */
  tick(state, events, rivalEvents, end) {
    this.pairSounds(state);
    for (const event of events) this.playerEvent(event);
    for (const event of rivalEvents ?? []) this.rivalEvent(event);
    const level = levelAt(state.pairs, state.startLevel);
    if (level > this.level) this.sfx.play('level-up');
    this.level = level;
    if (end && !this.ended) {
      this.ended = true;
      this.sfx.play(END_SOUNDS[end]);
    }
  }

  /** `rotate` if the same pair turned (a kick included), else `move` if it changed column. */
  pairSounds(state) {
    const now = pairOf(state);
    const before = this.pair;
    this.pair = now;
    if (!now || !before || now.pairs !== before.pairs) return;
    if (now.orientation !== before.orientation) this.sfx.play('rotate');
    else if (now.col !== before.col) this.sfx.play('move');
  }

  /** @param {import('../core/engine.js').Event} event */
  playerEvent(event) {
    const { sfx } = this;
    switch (event.type) {
      case 'lock':
        sfx.play('land');
        break;
      case 'splat':
        sfx.play('splat');
        if (event.chain >= 2) sfx.play('chain', { semitones: chainSemitones(event.chain, this.config.chainPitch) });
        break;
      case 'chainEnd':
        if (event.chain >= this.config.bigChain) sfx.play('big-chain');
        break;
      case 'gunkHit':
        sfx.play(event.cleared.length > 0 ? 'gunk-break' : 'gunk-crack');
        break;
      case 'attack':
        if (event.sent > 0) sfx.play('attack-send');
        else if (event.cancelled > 0) sfx.play('gunk-cancel');
        break;
      case 'drop':
        sfx.play('gunk-drop');
        break;
      case 'meter':
        if (event.meter === RULES.meter.max) sfx.play('meter-full');
        break;
      case 'rinse':
        sfx.play('rinse');
        break;
      case 'bomb':
        sfx.play('bomb');
        break;
      case 'overtime':
        this.overtimeGunk();
        break;
      default:
        break;
    }
  }

  /** @param {import('../core/engine.js').Event} event */
  rivalEvent(event) {
    if (event.type === 'attack' && event.sent > 0) this.sfx.play('gunk-incoming');
    // Overtime starts on both boards at once; a player already out hears it from the rival's side.
    else if (event.type === 'overtime' && !this.overtime) this.overtimeGunk();
  }

  /** The match's first overtime gunk sounds the alarm; later ones are gunk coming at the player. */
  overtimeGunk() {
    if (this.overtime) {
      this.sfx.play('gunk-incoming');
      return;
    }
    this.overtime = true;
    this.sfx.play('overtime');
  }
}

/** @param {import('../core/engine.js').State} state */
function pairOf({ pair, pairs }) {
  return pair ? { pairs, col: pair.col, orientation: pair.orientation } : null;
}
