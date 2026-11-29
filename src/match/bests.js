import { RULES_VERSION } from '../config/rules.js';
import { runRecord } from '../run/record.js';

// Personal bests and the last run record, in the browser's local storage only. Storage can be
// missing, full or blocked (private windows), so every access is guarded and a failure means "no
// best": the result still shows.

const PREFIX = 'splat-attack';

/**
 * @typedef {object} Best
 * @property {number} score
 * @property {number} matches
 * @property {number} laps
 */

/** The browser's local storage, or null where it can't be reached. */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** The key of a mode's best under a rules version. */
export function bestKey(mode, rulesVersion = RULES_VERSION) {
  return `${PREFIX}:best:${mode}:r${rulesVersion}`;
}

export const LAST_RUN_KEY = `${PREFIX}:last-run`;

function read(storage, key) {
  try {
    const text = storage?.getItem(key);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function write(storage, key, value) {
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
 * @param {Storage | null} [storage]
 * @returns {Best | null}
 */
export function loadBest(mode, storage = defaultStorage()) {
  const best = read(storage, bestKey(mode));
  return best && Number.isSafeInteger(best.score) ? best : null;
}

/**
 * Compares a finished run's record with the best for its mode, saves it if it's higher, and keeps it
 * as the last record. Edited runs (no record) neither set a best nor replace the last record.
 * @param {import('../run/record.js').RunRecord | null} record
 * @param {Storage | null} [storage]
 * @returns {{best: Best | null, isNew: boolean}} the best after this run
 */
export function saveRun(record, storage = defaultStorage()) {
  if (!record) return { best: null, isNew: false };
  write(storage, LAST_RUN_KEY, record);
  const previous = loadBest(record.mode, storage);
  if (previous && previous.score >= record.score) return { best: previous, isNew: false };
  const best = { score: record.score, matches: record.stats.matches, laps: record.stats.laps };
  return write(storage, bestKey(record.mode), best) ? { best, isNew: true } : { best: previous, isNew: false };
}

/**
 * Records a finished run and saves it: the last record, and the best if it beat it.
 * @param {import('../run/run.js').Run} run
 * @param {string} gameVersion
 * @param {Storage | null} [storage]
 */
export function storeRun(run, gameVersion, storage = defaultStorage()) {
  const record = runRecord(run, gameVersion);
  return { record, ...saveRun(record, storage) };
}

/**
 * The last run record, or null.
 * @param {Storage | null} [storage]
 * @returns {import('../run/record.js').RunRecord | null}
 */
export function loadLastRun(storage = defaultStorage()) {
  return read(storage, LAST_RUN_KEY);
}
