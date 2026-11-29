import { RIVALS } from '../config/rivals.js';
import { RULES_VERSION } from '../config/rules.js';
import { isMode, runStats } from './run.js';

// Run records: what a finished run leaves behind, for personal bests now and a verified leaderboard
// later. Only the player's inputs are kept; `npm run verify` recomputes everything else.

export const RECORD_FORMAT = 'splat-attack-run';
export const RECORD_VERSION = 1;
const MAX_MASK = 127;
const ENDS = { ladder: ['loss', 'draw', 'quit'], endless: ['topout', 'quit'] };

/**
 * @typedef {object} RunRecord
 * @property {string} format
 * @property {number} recordVersion
 * @property {string} gameVersion
 * @property {number} rulesVersion
 * @property {import('./run.js').Mode} mode
 * @property {number} seed
 * @property {import('./run.js').End} end
 * @property {number} score
 * @property {import('./run.js').RunMatch[]} matches
 * @property {ReturnType<typeof runStats>} stats
 */

/**
 * The record of a finished run, or null if a debug tool edited it.
 * @param {import('./run.js').Run} run
 * @param {string} gameVersion
 * @returns {RunRecord | null}
 */
export function runRecord(run, gameVersion) {
  if (run.end === null) throw new Error('The run is not over');
  if (!run.recordable) return null;
  return {
    format: RECORD_FORMAT,
    recordVersion: RECORD_VERSION,
    gameVersion,
    rulesVersion: RULES_VERSION,
    mode: run.mode,
    seed: run.seed,
    end: run.end,
    score: run.score,
    matches: JSON.parse(JSON.stringify(run.matches)),
    stats: runStats(run),
  };
}

const natural = (value) => Number.isSafeInteger(value) && value >= 0;

/**
 * Throws with a message if a record is malformed. It checks the shape only; verifyRecord checks the
 * numbers by replaying it.
 * @param {any} record
 * @returns {asserts record is RunRecord}
 */
export function validateRecord(record) {
  const fail = (message) => {
    throw new Error(`Invalid run record: ${message}`);
  };
  if (record === null || typeof record !== 'object' || Array.isArray(record)) fail('not an object');
  if (record.format !== RECORD_FORMAT) fail(`format must be "${RECORD_FORMAT}"`);
  if (record.recordVersion !== RECORD_VERSION) fail(`recordVersion must be ${RECORD_VERSION}`);
  if (typeof record.gameVersion !== 'string') fail('gameVersion must be a string');
  if (!Number.isSafeInteger(record.rulesVersion) || record.rulesVersion < 1) fail('rulesVersion must be 1 or more');
  if (!isMode(record.mode)) fail(`unknown mode ${JSON.stringify(record.mode)}`);
  if (!natural(record.seed) || record.seed > 0xffffffff) fail('seed must be an unsigned 32-bit integer');
  if (!ENDS[record.mode].includes(record.end)) fail(`a ${record.mode} run can't end as ${JSON.stringify(record.end)}`);
  if (!natural(record.score)) fail('score must be a whole number');
  if (!Array.isArray(record.matches)) fail('matches must be a list');
  if (record.stats === null || typeof record.stats !== 'object') fail('stats must be an object');
  const { matches, mode, end } = record;
  if (mode === 'endless' && matches.length > (end === 'quit' ? 0 : 1)) {
    fail(end === 'quit' ? 'an Endless run quit mid-match has no match' : 'an Endless run has one match');
  }
  if (end !== 'quit' && matches.length === 0) fail(`a run that ends as ${end} needs its last match`);
  matches.forEach((match, i) => {
    const at = `match ${i + 1}`;
    if (match === null || typeof match !== 'object') fail(`${at} must be an object`);
    if (mode === 'ladder') {
      if (!Number.isSafeInteger(match.rival) || match.rival < 1 || match.rival > RIVALS.length) {
        fail(`${at} has no rival 1 to ${RIVALS.length}`);
      }
    } else if (match.rival !== null) fail(`${at} can't have a rival in Endless`);
    if (!Number.isSafeInteger(match.lap) || match.lap < 1) fail(`${at} lap must be 1 or more`);
    for (const key of ['points', 'gunkPoints', 'ticks'])
      if (!natural(match[key])) fail(`${at} ${key} must be a whole number`);
    if (!natural(match.bonus?.speed) || !natural(match.bonus?.clean)) fail(`${at} bonus must have speed and clean`);
    const last = i === matches.length - 1;
    const expected = mode === 'endless' ? 'topout' : last && end !== 'quit' ? end : 'win';
    if (match.outcome !== expected) fail(`${at} must be a ${expected}, not ${JSON.stringify(match.outcome)}`);
    if (!Array.isArray(match.inputs)) fail(`${at} inputs must be a list`);
    match.inputs.forEach((run, j) => {
      if (!Array.isArray(run) || run.length !== 2) fail(`${at} input ${j} must be [mask, ticks]`);
      const [mask, ticks] = run;
      if (!Number.isInteger(mask) || mask < 0 || mask > MAX_MASK) fail(`${at} input ${j} has an invalid mask`);
      if (!Number.isSafeInteger(ticks) || ticks < 1) fail(`${at} input ${j} has an invalid tick count`);
    });
  });
}
