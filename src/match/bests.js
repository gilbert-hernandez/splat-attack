import { RULES_VERSION } from '../config/rules.js';
import { runRecord } from '../run/record.js';
import { loadBest as loadArcadeBest, recordScore, scoresKey } from './arcadeScores.js';

// Personal bests, kept through Arcade Scores v1 (`arcade.scores.v1.splat-attack`, see Arcade's
// docs/high-scores.md), and the last run record, kept in our own key. Storage can be missing, full or
// blocked (private windows), so every access is guarded and a failure means "no best": the result
// still shows. When the game is framed by Arcade, the client also posts each run to the page.

/** The game's slug in the Arcade catalog. */
export const SCORES_GAME = 'splat-attack';

const PREFIX = 'splat-attack';
const MODES = /** @type {const} */ (['ladder', 'endless']);

export const LAST_RUN_KEY = `${PREFIX}:last-run`;

/**
 * @typedef {import('./arcadeScores.js').Best} Best
 * @typedef {{best: Best | null, isNew: boolean}} Saved
 * @typedef {{storage?: Storage | null, target?: {postMessage: Function} | null, warn?: (message: string) => void}} Options
 */

/** The browser's local storage, or null where it can't be reached. */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** A client rejection is a bug in the game: said in dev builds, silent in production. */
function defaultWarn(message) {
  if (import.meta.env?.DEV) console.warn(message);
}

/**
 * The Arcade mode for a run mode under a rules version: scores from different rules never compare.
 * @param {string} mode `ladder` or `endless`
 * @param {number} [rulesVersion]
 */
export function scoreMode(mode, rulesVersion = RULES_VERSION) {
  return `${mode}-r${rulesVersion}`;
}

/** The key earlier versions (up to 0.2.1) kept a mode's best in. Read only by the migration. */
export function legacyBestKey(mode, rulesVersion = RULES_VERSION) {
  return `${PREFIX}:best:${mode}:r${rulesVersion}`;
}

function readJson(storage, key) {
  try {
    const text = storage?.getItem(key);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function writeJson(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value));
    return storage != null;
  } catch {
    return false;
  }
}

/**
 * The best for a mode under the current rules version, or null.
 * @param {string} mode
 * @param {Options} [options]
 * @returns {Best | null}
 */
export function loadBest(mode, { storage = defaultStorage() } = {}) {
  return loadArcadeBest(SCORES_GAME, scoreMode(mode), { storage });
}

/**
 * The Arcade entry for a run record: what the leaderboard gets. Only numbers go in `stats`; the full
 * record stays in the browser.
 * @param {import('../run/record.js').RunRecord} record
 */
export function scoreEntry(record) {
  const { matches, laps, longestChain, gunkSent, ticks } = record.stats;
  return {
    game: SCORES_GAME,
    mode: scoreMode(record.mode, record.rulesVersion),
    score: record.score,
    gameVersion: record.gameVersion,
    timeMs: Math.round((ticks * 1000) / 60),
    stats: { matches, laps, longestChain, gunkSent, ticks, seed: record.seed, rulesVersion: record.rulesVersion },
  };
}

/**
 * Keeps a finished run's record as the last record, then records it with Arcade: the best if it's
 * higher, a pending entry, and a message to the Arcade page when framed. Edited runs (no record)
 * change nothing. Never throws.
 * @param {import('../run/record.js').RunRecord | null} record
 * @param {Options} [options]
 * @returns {Saved} the best after this run
 */
export function saveRun(record, { storage = defaultStorage(), target, warn = defaultWarn } = {}) {
  if (!record) return { best: null, isNew: false };
  writeJson(storage, LAST_RUN_KEY, record);
  try {
    return recordScore(scoreEntry(record), target === undefined ? { storage } : { storage, target });
  } catch (error) {
    warn(`[scores] run not recorded: ${error instanceof Error ? error.message : error}`);
    try {
      return { best: loadBest(record.mode, { storage }), isNew: false };
    } catch {
      return { best: null, isNew: false };
    }
  }
}

/**
 * Records a finished run and saves it: the last record, and the best if it beat it.
 * @param {import('../run/run.js').Run} run
 * @param {string} gameVersion
 * @param {Options} [options]
 */
export function storeRun(run, gameVersion, options = {}) {
  const record = runRecord(run, gameVersion);
  return { record, ...saveRun(record, options) };
}

/**
 * The last run record, or null.
 * @param {Options} [options]
 * @returns {import('../run/record.js').RunRecord | null}
 */
export function loadLastRun({ storage = defaultStorage() } = {}) {
  return readJson(storage, LAST_RUN_KEY);
}

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const isScore = (value) => Number.isSafeInteger(value) && value >= 0;
const isText = (value) => typeof value === 'string' && value.length > 0;
/** A best the client would keep (the same rule as its own check). */
const isBest = (value) => isPlainObject(value) && isScore(value.score) && isText(value.at) && isText(value.gameVersion);

/**
 * Copies the bests earlier versions kept (`splat-attack:best:<mode>:r<n>`) into the Arcade key, once:
 * a mode that already has an Arcade best keeps it. Queues and posts nothing, since a migrated best has
 * no run behind it, writes nothing when the Arcade key can't be read, and leaves the old keys alone.
 * @param {{storage?: Storage | null, now?: () => Date}} [options]
 * @returns {boolean} whether it wrote
 */
export function migrateBests({ storage = defaultStorage(), now = () => new Date() } = {}) {
  if (!storage) return false;
  const found = [];
  for (const mode of MODES) {
    for (let n = 1; n <= RULES_VERSION; n++) {
      const old = readJson(storage, legacyBestKey(mode, n));
      if (isPlainObject(old) && isScore(old.score)) found.push({ mode: scoreMode(mode, n), score: old.score });
    }
  }
  if (found.length === 0) return false;

  const key = scoresKey(SCORES_GAME);
  let data;
  try {
    const text = storage.getItem(key);
    data = text ? JSON.parse(text) : {};
  } catch {
    return false; // never write a key we couldn't read
  }
  if (!isPlainObject(data)) return false;
  const best = isPlainObject(data.best) ? { ...data.best } : {};

  const at = now().toISOString();
  let changed = false;
  for (const { mode, score } of found) {
    if (isBest(best[mode])) continue;
    best[mode] = { score, at, gameVersion: 'pre-0.2.2' };
    changed = true;
  }
  return changed && writeJson(storage, key, { ...data, best });
}
