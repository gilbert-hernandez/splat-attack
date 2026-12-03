// Pure sound rules (SA-16, ported from Gun Hands GH-29): throttling, the chain pitch and pitch jitter.
// No Phaser imports, so they can be unit-tested.

/** @typedef {import('../config/audio.js').SoundConfig} SoundConfig */

/**
 * Should a request for a sound be played? It is dropped when it comes sooner than
 * `minIntervalMs` after the last accepted play, or while `maxVoices` plays are sounding.
 * @param {{ lastMs: number | null, voices: number }} state the sound's last accepted play time and live plays
 * @param {number} now ms
 * @param {Pick<SoundConfig, 'minIntervalMs' | 'maxVoices'>} cfg
 * @returns {boolean}
 */
export function throttle(state, now, cfg) {
  if (state.voices >= cfg.maxVoices) return false;
  if (state.lastMs !== null && now - state.lastMs < cfg.minIntervalMs) return false;
  return true;
}

/**
 * The pitch of `chain` at a chain step: the base pitch at step 2, `step` semitones higher for each
 * later step, at most `max`.
 * @param {number} chain the chain step, from 2
 * @param {{ step: number, max: number }} cfg
 */
export function chainSemitones(chain, cfg) {
  return Math.min(Math.max(0, chain - 2) * cfg.step, cfg.max);
}

/**
 * A random pitch offset in [-range, range] semitones (0 when range is 0).
 * @param {() => number} rng returns [0, 1)
 * @param {number} range
 */
export function jitter(rng, range) {
  return range > 0 ? (rng() * 2 - 1) * range : 0;
}

/** Playback rate for a pitch shift in semitones (12 = one octave up, double speed). */
export function rateFor(semitones) {
  return 2 ** (semitones / 12);
}
