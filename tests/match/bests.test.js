import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../../src/config/rules.js';
import { LAST_RUN_KEY, bestKey, loadBest, loadLastRun, saveRun } from '../../src/match/bests.js';

/** A Storage stand-in. */
function memory() {
  const data = new Map();
  return /** @type {Storage} */ (
    /** @type {unknown} */ ({
      getItem: (key) => (data.has(key) ? data.get(key) : null),
      setItem: (key, value) => data.set(key, String(value)),
      data,
    })
  );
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

const record = (mode, score) => /** @type {any} */ ({ mode, score, stats: { matches: 3, laps: 1 } });

describe('personal bests', () => {
  it('saves a first run as a new best, and keeps the last record', () => {
    const storage = memory();
    expect(saveRun(record('ladder', 500), storage)).toEqual({ best: { score: 500, matches: 3, laps: 1 }, isNew: true });
    expect(loadBest('ladder', storage)?.score).toBe(500);
    expect(loadLastRun(storage)?.score).toBe(500);
  });

  it('keeps the higher score', () => {
    const storage = memory();
    saveRun(record('ladder', 500), storage);
    expect(saveRun(record('ladder', 300), storage)).toMatchObject({ best: { score: 500 }, isNew: false });
    expect(saveRun(record('ladder', 900), storage)).toMatchObject({ best: { score: 900 }, isNew: true });
    expect(loadLastRun(storage)?.score).toBe(900);
  });

  it('keeps modes apart', () => {
    const storage = memory();
    saveRun(record('ladder', 5000), storage);
    expect(saveRun(record('endless', 100), storage)).toMatchObject({ best: { score: 100 }, isNew: true });
    expect(loadBest('ladder', storage)?.score).toBe(5000);
  });

  it('ignores bests from another rules version', () => {
    const storage = memory();
    storage.setItem(bestKey('ladder', RULES_VERSION + 1), JSON.stringify({ score: 99999 }));
    expect(loadBest('ladder', storage)).toBeNull();
    expect(bestKey('ladder')).toBe(`splat-attack:best:ladder:r${RULES_VERSION}`);
  });

  it('saves nothing for an edited run', () => {
    const storage = memory();
    expect(saveRun(null, storage)).toEqual({ best: null, isNew: false });
    expect(storage.getItem(LAST_RUN_KEY)).toBeNull();
  });

  it('works without storage, or with storage that throws', () => {
    expect(saveRun(record('ladder', 1), blocked)).toEqual({ best: null, isNew: false });
    expect(loadBest('ladder', blocked)).toBeNull();
    expect(loadLastRun(blocked)).toBeNull();
    expect(saveRun(record('ladder', 1), null)).toEqual({ best: null, isNew: false });
  });

  it('treats unreadable saved data as no best', () => {
    const storage = memory();
    storage.setItem(bestKey('ladder'), '{not json');
    expect(loadBest('ladder', storage)).toBeNull();
  });
});
