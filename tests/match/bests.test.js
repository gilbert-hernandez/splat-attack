import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { RULES_VERSION } from '../../src/config/rules.js';
import {
  LAST_RUN_KEY,
  SCORES_GAME,
  legacyBestKey,
  loadBest,
  loadLastRun,
  migrateBests,
  saveRun,
  scoreMode,
} from '../../src/match/bests.js';

const KEY = `arcade.scores.v1.${SCORES_GAME}`;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NOW = () => new Date('2026-12-03T12:00:00.000Z');

/** A Storage stand-in. */
function memory() {
  const data = new Map();
  const writes = [];
  return /** @type {any} */ ({
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      writes.push(key);
      data.set(key, String(value));
    },
    data,
    writes,
  });
}

const blocked = /** @type {Storage} */ (
  /** @type {unknown} */ ({
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  })
);

/** A stand-in parent window. */
function parent() {
  const messages = [];
  return { postMessage: (message, origin) => messages.push({ message, origin }), messages };
}

const stats = { matches: 3, laps: 1, longestChain: 4, gunkSent: 21, ticks: 36000 };
const record = (mode, score, extra = {}) =>
  /** @type {any} */ ({
    format: 'splat-attack-run',
    gameVersion: '0.2.2',
    rulesVersion: RULES_VERSION,
    mode,
    seed: 4000000000,
    end: 'loss',
    score,
    matches: [],
    stats,
    ...extra,
  });

const stored = (storage) => JSON.parse(storage.getItem(KEY));
const save = (rec, storage, target = null) => saveRun(rec, { storage, target });

describe('Arcade modes', () => {
  it('names each mode after the run mode and the rules version', () => {
    expect(scoreMode('ladder')).toBe(`ladder-r${RULES_VERSION}`);
    expect(scoreMode('endless', 1)).toBe('endless-r1');
    for (const slug of [SCORES_GAME, scoreMode('ladder'), scoreMode('endless')]) expect(slug).toMatch(SLUG);
  });
});

describe('personal bests', () => {
  it('saves a first run as a new best, queues it, and keeps the last record', () => {
    const storage = memory();
    const saved = save(record('ladder', 500), storage);
    expect(saved).toMatchObject({ best: { score: 500, gameVersion: '0.2.2' }, isNew: true });
    expect(loadBest('ladder', { storage })?.score).toBe(500);
    expect(loadLastRun({ storage })?.score).toBe(500);
    const { best, pending } = stored(storage);
    expect(Object.keys(best)).toEqual([scoreMode('ladder')]);
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      v: 1,
      game: 'splat-attack',
      mode: scoreMode('ladder'),
      score: 500,
      gameVersion: '0.2.2',
      timeMs: 600000,
      stats: { ...stats, seed: 4000000000, rulesVersion: RULES_VERSION },
    });
    expect(Object.keys(pending[0].stats)).toHaveLength(7);
  });

  it('rounds the play time from ticks', () => {
    const storage = memory();
    save(record('endless', 10, { stats: { ...stats, ticks: 1 } }), storage);
    expect(stored(storage).pending[0].timeMs).toBe(17);
  });

  it('keeps the higher score, and queues every run', () => {
    const storage = memory();
    save(record('ladder', 500), storage);
    expect(save(record('ladder', 500), storage)).toMatchObject({ best: { score: 500 }, isNew: false });
    expect(save(record('ladder', 300), storage)).toMatchObject({ best: { score: 500 }, isNew: false });
    expect(save(record('ladder', 900), storage)).toMatchObject({ best: { score: 900 }, isNew: true });
    expect(stored(storage).pending.map((e) => e.score)).toEqual([500, 500, 300, 900]);
    expect(loadLastRun({ storage })?.score).toBe(900);
  });

  it('keeps modes apart', () => {
    const storage = memory();
    save(record('ladder', 5000), storage);
    expect(save(record('endless', 100), storage)).toMatchObject({ best: { score: 100 }, isNew: true });
    expect(loadBest('ladder', { storage })?.score).toBe(5000);
    expect(loadBest('endless', { storage })?.score).toBe(100);
  });

  it('ignores bests from another rules version', () => {
    const storage = memory();
    save(record('ladder', 99999, { rulesVersion: RULES_VERSION + 1 }), storage);
    expect(loadBest('ladder', { storage })).toBeNull();
  });

  it('saves, queues and posts nothing for an edited run', () => {
    const storage = memory();
    const target = parent();
    expect(save(null, storage, target)).toEqual({ best: null, isNew: false });
    expect(storage.writes).toEqual([]);
    expect(storage.getItem(LAST_RUN_KEY)).toBeNull();
    expect(target.messages).toEqual([]);
  });

  it('posts the run to the Arcade page when framed, and not otherwise', () => {
    vi.stubGlobal('location', { origin: 'https://arcade.example' });
    const storage = memory();
    const target = parent();
    save(record('endless', 700), storage, target);
    vi.unstubAllGlobals();
    expect(target.messages).toHaveLength(1);
    const { message, origin } = target.messages[0];
    expect(origin).toBe('https://arcade.example');
    expect(message).toMatchObject({ type: 'arcade:score', v: 1, game: 'splat-attack', mode: scoreMode('endless') });
    expect(message.id).toBe(stored(storage).pending[0].id);

    const alone = memory();
    expect(() => save(record('endless', 700), alone, null)).not.toThrow();
    expect(stored(alone).pending).toHaveLength(1);
  });

  it('works without storage, or with storage that throws', () => {
    expect(save(record('ladder', 1), blocked)).toEqual({ best: null, isNew: false });
    expect(loadBest('ladder', { storage: blocked })).toBeNull();
    expect(loadLastRun({ storage: blocked })).toBeNull();
    expect(save(record('ladder', 1), null)).toEqual({ best: null, isNew: false });
  });

  it('treats an unreadable Arcade key as no best', () => {
    const storage = memory();
    storage.setItem(KEY, '{not json');
    expect(loadBest('ladder', { storage })).toBeNull();
  });

  it('warns and carries on when the client rejects the entry', () => {
    const storage = memory();
    save(record('ladder', 400), storage);
    const warn = vi.fn();
    expect(saveRun(record('ladder', 1.5), { storage, target: null, warn })).toMatchObject({
      best: { score: 400 },
      isNew: false,
    });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('score'));
    expect(stored(storage).pending).toHaveLength(1);
  });
});

describe('migration from the old keys', () => {
  const old = (storage, mode, score, n = 1) =>
    storage.setItem(legacyBestKey(mode, n), JSON.stringify({ score, matches: 3, laps: 1 }));

  it('copies an old best with no Arcade key', () => {
    const storage = memory();
    old(storage, 'ladder', 12340);
    expect(migrateBests({ storage, now: NOW })).toBe(true);
    expect(stored(storage)).toEqual({
      best: { 'ladder-r1': { score: 12340, at: '2026-12-03T12:00:00.000Z', gameVersion: 'pre-0.2.2' } },
    });
    // Old bests are rulesVersion 1's, so they don't count as the current rules' best.
    expect(stored(storage).best['ladder-r1'].score).toBe(12340);
    if (RULES_VERSION > 1) expect(loadBest('ladder', { storage })).toBeNull();
    expect(storage.getItem(legacyBestKey('ladder', 1))).not.toBeNull();
  });

  it('copies both modes at once', () => {
    const storage = memory();
    old(storage, 'ladder', 12340);
    old(storage, 'endless', 800);
    migrateBests({ storage, now: NOW });
    expect(stored(storage).best['endless-r1'].score).toBe(800);
    expect(storage.writes.filter((k) => k === KEY)).toHaveLength(1);
  });

  it('keeps an Arcade best that is already there', () => {
    const storage = memory();
    save(record('ladder', 20000, { rulesVersion: 1 }), storage);
    old(storage, 'ladder', 12340);
    expect(migrateBests({ storage, now: NOW })).toBe(false);
    expect(stored(storage).best['ladder-r1'].score).toBe(20000);
  });

  it('adds the best and keeps pending entries and other fields', () => {
    const storage = memory();
    save(record('endless', 50, { rulesVersion: 1 }), storage);
    const before = stored(storage);
    storage.setItem(KEY, JSON.stringify({ ...before, extra: 1 }));
    old(storage, 'ladder', 12340);
    migrateBests({ storage, now: NOW });
    const after = stored(storage);
    expect(after.pending).toEqual(before.pending);
    expect(after.extra).toBe(1);
    expect(after.best['endless-r1'].score).toBe(50);
    expect(after.best['ladder-r1'].score).toBe(12340);
  });

  it('writes nothing for a missing or bad old best', () => {
    const storage = memory();
    expect(migrateBests({ storage, now: NOW })).toBe(false);
    storage.setItem(legacyBestKey('ladder', 1), '{bad');
    storage.setItem(legacyBestKey('endless', 1), JSON.stringify({ score: 'abc' }));
    expect(migrateBests({ storage, now: NOW })).toBe(false);
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('never overwrites an Arcade key it could not read', () => {
    const storage = memory();
    storage.setItem(KEY, 'abc');
    old(storage, 'ladder', 12340);
    expect(migrateBests({ storage, now: NOW })).toBe(false);
    expect(storage.getItem(KEY)).toBe('abc');
    storage.setItem(KEY, '[1]');
    expect(migrateBests({ storage, now: NOW })).toBe(false);
  });

  it('runs once', () => {
    const storage = memory();
    old(storage, 'ladder', 12340);
    expect(migrateBests({ storage, now: NOW })).toBe(true);
    expect(migrateBests({ storage, now: NOW })).toBe(false);
    expect(storage.writes.filter((k) => k === KEY)).toHaveLength(1);
  });

  it('copes with blocked or missing storage', () => {
    expect(migrateBests({ storage: blocked, now: NOW })).toBe(false);
    expect(migrateBests({ storage: null, now: NOW })).toBe(false);
  });
});

const arcadeClient = join(homedir(), 'Arcade/resources/js/scores/client/arcade-scores.js');

describe.skipIf(!existsSync(arcadeClient))('the copied client', () => {
  it('is identical to Arcade’s', () => {
    const copy = readFileSync(new URL('../../src/match/arcadeScores.js', import.meta.url));
    expect(copy.equals(readFileSync(arcadeClient))).toBe(true);
  });
});
