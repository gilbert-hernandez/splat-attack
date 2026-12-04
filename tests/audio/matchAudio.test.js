import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import MatchAudio from '../../src/audio/MatchAudio.js';
import Sfx from '../../src/audio/Sfx.js';
import { AUDIO } from '../../src/config/audio.js';
import { hashState, playReplay } from '../../src/core/replay.js';
import { RULES } from '../../src/config/rules.js';

/** A board with only what MatchAudio reads. */
function board({ pairs = 1, col = 3, orientation = 0, falling = true, startLevel = 1 } = {}) {
  return /** @type {any} */ ({
    pairs,
    startLevel,
    pair: falling ? { col, orientation, row: 0, pivot: 1, other: 2, progress: 0, budget: 0 } : null,
  });
}

function make(start = board()) {
  const played = [];
  const sfx = {
    play: (slug, opts) => {
      played.push(opts?.semitones ? `${slug}@${opts.semitones}` : slug);
      return /** @type {const} */ ('played');
    },
  };
  const audio = new MatchAudio(sfx, start);
  /** One tick: returns what it played. */
  const tick = (state, events = [], rivalEvents = null, end = null) => {
    played.length = 0;
    audio.tick(state, /** @type {any} */ (events), /** @type {any} */ (rivalEvents), end);
    return [...played];
  };
  return { audio, tick };
}

const splat = (chain) => ({ type: 'splat', chain, groups: [], points: 0 });
const attack = (sent, cancelled = 0) => ({ type: 'attack', gunk: sent + cancelled, cancelled, sent, pending: 0 });
const overtime = { type: 'overtime', gunk: 1, pending: 1 };

describe('MatchAudio: the falling pair', () => {
  it('plays move when the pair changes column', () => {
    const { tick } = make();
    expect(tick(board({ col: 4 }))).toEqual(['move']);
    expect(tick(board({ col: 4 }))).toEqual([]);
  });

  it('plays only rotate when a turn also kicks the pair sideways', () => {
    const { tick } = make();
    expect(tick(board({ col: 2, orientation: 1 }))).toEqual(['rotate']);
  });

  it('is silent when a new pair spawns somewhere else', () => {
    const { tick } = make(board({ col: 1 }));
    expect(tick(board({ falling: false }))).toEqual([]);
    expect(tick(board({ pairs: 2, col: 3, orientation: 2 }))).toEqual([]);
    expect(tick(board({ pairs: 2, col: 4, orientation: 2 }))).toEqual(['move']);
  });
});

describe('MatchAudio: the player board', () => {
  it('plays land, then splat, then splat and chain for a two-step chain', () => {
    const { tick } = make();
    const still = board({ falling: false });
    expect(tick(still, [{ type: 'lock', cells: [] }])).toEqual(['land']);
    expect(tick(still, [splat(1)])).toEqual(['splat']);
    expect(tick(still, [splat(2)])).toEqual(['splat', 'chain']);
    expect(tick(still, [{ type: 'chainEnd', chain: 2, points: 0 }])).toEqual([]);
  });

  it('steps chain up in pitch and plays big-chain when a long chain ends', () => {
    const { tick } = make();
    const still = board({ falling: false });
    const step = AUDIO.chainPitch.step;
    expect(tick(still, [splat(3)])).toEqual(['splat', `chain@${step}`]);
    expect(tick(still, [splat(4)])).toEqual(['splat', `chain@${2 * step}`]);
    expect(tick(still, [{ type: 'chainEnd', chain: AUDIO.bigChain, points: 0 }])).toEqual(['big-chain']);
  });

  it('plays gunk-break when any gunk clears, else gunk-crack', () => {
    const { tick } = make();
    const cell = { col: 0, row: 0 };
    expect(tick(board(), [{ type: 'gunkHit', cracked: [cell], cleared: [] }])).toEqual(['gunk-crack']);
    expect(tick(board(), [{ type: 'gunkHit', cracked: [cell], cleared: [cell] }])).toEqual(['gunk-break']);
  });

  it('plays attack-send when gunk goes out, gunk-cancel when it only cancels', () => {
    const { tick } = make();
    expect(tick(board(), [attack(3, 2)])).toEqual(['attack-send']);
    expect(tick(board(), [attack(0, 2)])).toEqual(['gunk-cancel']);
    expect(tick(board(), [attack(0, 0)])).toEqual([]);
  });

  it('plays the drop, meter and meter-move sounds', () => {
    const { tick } = make();
    expect(tick(board(), [{ type: 'drop', cells: [] }])).toEqual(['gunk-drop']);
    expect(tick(board(), [{ type: 'meter', added: 10, meter: RULES.meter.max - 1 }])).toEqual([]);
    expect(tick(board(), [{ type: 'meter', added: 1, meter: RULES.meter.max }])).toEqual(['meter-full']);
    expect(tick(board(), [{ type: 'rinse', removed: 3 }])).toEqual(['rinse']);
    expect(tick(board(), [{ type: 'bomb', target: { col: 0, row: 0 }, cells: [], color: 1 }])).toEqual(['bomb']);
  });

  it('plays level-up when the level rises, but not for the starting level', () => {
    const { tick } = make(board({ pairs: 1, startLevel: 3 }));
    expect(tick(board({ pairs: RULES.pairsPerLevel, startLevel: 3, falling: false }))).toEqual([]);
    expect(tick(board({ pairs: RULES.pairsPerLevel + 1, startLevel: 3, falling: false }))).toEqual(['level-up']);
  });
});

describe('MatchAudio: the rival board', () => {
  it('only plays gunk-incoming, for gunk sent at the player', () => {
    const { tick } = make();
    const rival = [{ type: 'lock', cells: [] }, splat(1), splat(2), attack(4), { type: 'drop', cells: [] }];
    expect(tick(board(), [], rival)).toEqual(['gunk-incoming']);
    expect(tick(board(), [], [attack(0, 3)])).toEqual([]);
  });

  it('plays overtime once at the start, then gunk-incoming for later overtime gunk', () => {
    const { tick } = make();
    expect(tick(board(), [overtime], [overtime])).toEqual(['overtime']);
    expect(tick(board(), [overtime], [overtime])).toEqual(['gunk-incoming']);
  });

  it("hears overtime from the rival's board when the player's has none", () => {
    const { tick } = make();
    expect(tick(board(), [], [overtime])).toEqual(['overtime']);
    expect(tick(board(), [], [overtime])).toEqual([]);
  });
});

describe('MatchAudio: the rival inspired', () => {
  const setup = () => {
    const played = [];
    const audio = new MatchAudio({ play: (slug) => (played.push(slug), /** @type {const} */ ('played')) }, board());
    return { audio, played };
  };

  it('plays rival-inspired once as each bout starts', () => {
    const { audio, played } = setup();
    for (const inspired of [false, true, true, true, false, false, true]) audio.rivalMood(inspired);
    expect(played).toEqual(['rival-inspired', 'rival-inspired']);
  });

  it('stays quiet once the match has ended', () => {
    const { audio, played } = setup();
    audio.tick(board(), [], [], 'win');
    played.length = 0;
    audio.rivalMood(true);
    expect(played).toEqual([]);
  });

  it('is never throttled by its own config', () => {
    expect(AUDIO.sounds['rival-inspired'].minIntervalMs).toBe(0);
  });
});

describe('MatchAudio: the end', () => {
  it.each([
    ['over', 'game-over'],
    ['win', 'match-win'],
    ['loss', 'match-lose'],
    ['draw', 'match-draw'],
  ])('plays the %s sound once', (end, sound) => {
    const { tick } = make();
    expect(tick(board(), [], null, /** @type {any} */ (end))).toEqual([sound]);
    expect(tick(board(), [], null, /** @type {any} */ (end))).toEqual([]);
  });
});

describe('MatchAudio never changes a match', () => {
  const { replay } = JSON.parse(readFileSync(new URL('../core/replays/versus.json', import.meta.url), 'utf8'));
  const quiet = hashState(playReplay(JSON.parse(JSON.stringify(replay))));

  it.each([false, true])('ends a stored versus replay on the same hash (muted: %s)', (muted) => {
    const sound = { locked: false, mute: false, add: () => ({ once: () => {}, play: () => {}, destroy: () => {} }) };
    const store = { loadMuted: () => muted, saveMuted: () => {} };
    const sfx = new Sfx({ sound, available: Object.keys(AUDIO.sounds), now: () => 0, store });
    const results = [];
    const play = sfx.play.bind(sfx);
    sfx.play = (slug, opts) => {
      const result = play(slug, opts);
      results.push(result);
      return result;
    };
    let audio = null;
    const match = playReplay(JSON.parse(JSON.stringify(replay)), (m, [events, rivalEvents]) => {
      audio ??= new MatchAudio(sfx, m.boards[0]);
      audio.tick(m.boards[0], events, rivalEvents, m.outcome);
    });
    expect(hashState(match)).toBe(quiet);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r === (muted ? 'muted' : 'played') || r === 'throttled')).toBe(true);
  });
});
