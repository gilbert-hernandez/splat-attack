// Sound effect tunables (SA-16). The audio code reads these; don't hard-code them elsewhere.
// Starting values; Gilbert's by-ear pass tunes them. The sounds themselves are presets in
// assets-src/sfx/splat-attack.sfx.json (retune in /sfx and re-export instead of changing code).

/**
 * @typedef {object} SoundConfig
 * @property {number} volume 0-1, multiplied by `masterVolume`
 * @property {number} minIntervalMs a request this soon after the last accepted play of the same sound is dropped
 * @property {number} maxVoices a request while this many plays of the sound are sounding is dropped
 * @property {number} pitchJitter each accepted play is shifted by a random amount in ±this many semitones
 */

/** @type {(o?: Partial<SoundConfig>) => SoundConfig} */
const sound = ({ volume = 1, minIntervalMs = 0, maxVoices = 2, pitchJitter = 0 } = {}) => ({
  volume,
  minIntervalMs,
  maxVoices,
  pitchJitter,
});

// Every sound the game plays, keyed by slug: the WAV is src/assets/sfx/<slug>.wav.
// ASSETS.md's sound table lists exactly these slugs (tests/config/audio.test.js checks this).
const sounds = {
  move: sound({ minIntervalMs: 60, maxVoices: 1, pitchJitter: 0.5 }),
  rotate: sound({ minIntervalMs: 60, maxVoices: 1 }),
  land: sound({ minIntervalMs: 50 }),
  splat: sound({ minIntervalMs: 50, pitchJitter: 1 }),
  chain: sound(),
  'big-chain': sound(),
  'gunk-crack': sound({ minIntervalMs: 50, pitchJitter: 1 }),
  'gunk-break': sound(),
  'attack-send': sound(),
  'gunk-cancel': sound(),
  'gunk-incoming': sound(),
  'gunk-drop': sound(),
  'meter-full': sound(),
  rinse: sound(),
  bomb: sound(),
  overtime: sound(),
  // SA-15: once per bout of inspiration, never dropped for being frequent.
  'rival-inspired': sound({ maxVoices: 1 }),
  'level-up': sound(),
  'game-over': sound(),
  'match-win': sound(),
  'match-lose': sound(),
  'match-draw': sound(),
  'new-best': sound(),
  'match-start': sound(),
  pause: sound(),
  'ui-hover': sound({ minIntervalMs: 80, maxVoices: 1 }),
  'ui-click': sound(),
  'ui-back': sound(),
};

/** @typedef {keyof typeof sounds} SoundSlug */

export const AUDIO = {
  masterVolume: 0.8,
  sounds,
  // Chain step 2 plays `chain` at the base pitch; each later step is `step` semitones higher, up to `max`.
  chainPitch: { step: 2, max: 12 },
  // A chain this long plays `big-chain` when it ends.
  bigChain: 4,
  // localStorage key for the remembered mute state.
  storageKey: 'splat-attack:muted',
  // The SOUND ON / SOUND OFF toggle's words; its places are `title.sound` and `pause.sound` in the layout.
  toggle: { on: 'SOUND ON', off: 'SOUND OFF' },
};
