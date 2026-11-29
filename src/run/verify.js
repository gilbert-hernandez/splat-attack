import { rivalInput } from '../ai/rival.js';
import { RULES_VERSION } from '../config/rules.js';
import { step } from '../core/engine.js';
import { isOver } from '../core/replay.js';
import { stepVersus } from '../core/versus.js';
import { validateRecord } from './record.js';
import { createMatch, createRun, createTally, finishMatch, nextMatch, quitRun, runStats, tallyEvents } from './run.js';

// Verifies a run record by playing it again: the pieces come from the run seed, the rivals' inputs
// are recomputed, and only the player's inputs are taken from the record. Every claimed number is
// compared with the recomputed one.

/**
 * @typedef {object} Verified
 * @property {boolean} ok
 * @property {string | null} difference the first difference, or why the record can't be verified
 * @property {import('./run.js').RunMatch[]} matches the recomputed matches (inputs left out)
 * @property {number} score the recomputed score
 */

const MATCH_KEYS = ['rival', 'lap', 'outcome', 'ticks', 'points', 'gunkPoints'];

/**
 * Plays one match from the player's inputs, rivals recomputed.
 * @param {import('./run.js').MatchSetup} setup
 * @param {number[][]} inputs
 * @param {(tick: number) => void} [onTick]
 * @returns {{result: import('./run.js').MatchResult | null, problem: string | null}}
 */
export function playMatch(setup, inputs, onTick = () => {}) {
  const { match, bot } = createMatch(setup);
  const versus = 'boards' in match;
  const board = versus ? match.boards[0] : match;
  const tally = createTally();
  for (let run = 0; run < inputs.length; run++) {
    const [mask, ticks] = inputs[run];
    for (let i = 0; i < ticks; i++) {
      if (isOver(match)) return { result: null, problem: 'inputs go on after the match ended' };
      if (versus) {
        const rival = rivalInput(/** @type {any} */ (bot), match.boards[1], board);
        tallyEvents(tally, stepVersus(match, mask, rival)[0]);
      } else {
        tallyEvents(tally, step(board, mask));
      }
      onTick(match.tick);
    }
  }
  if (!isOver(match)) return { result: null, problem: 'the inputs end before the match does' };
  const outcome = versus ? match.outcome : null;
  return { result: { board, outcome, ticks: match.tick, inputs, ...tally }, problem: null };
}

/**
 * Replays a run record and compares every claimed number.
 * @param {unknown} record
 * @param {{onMatch?: (index: number, count: number) => void}} [options]
 * @returns {Verified}
 */
export function verifyRecord(record, { onMatch = () => {} } = {}) {
  const verified = { ok: false, difference: null, matches: [], score: 0 };
  try {
    validateRecord(record);
  } catch (error) {
    return { ...verified, difference: /** @type {Error} */ (error).message };
  }
  if (record.rulesVersion !== RULES_VERSION) {
    const difference = `the record is rulesVersion ${record.rulesVersion}, but this build is rulesVersion ${RULES_VERSION}, so it can't be verified here`;
    return { ...verified, difference };
  }
  const run = createRun(record.mode, record.seed);
  for (let i = 0; i < record.matches.length; i++) {
    onMatch(i, record.matches.length);
    const claimed = record.matches[i];
    const { result, problem } = playMatch(nextMatch(run), claimed.inputs);
    if (problem) return { ...verified, ...summary(run), difference: `match ${i + 1}: ${problem}` };
    const { inputs: _inputs, ...entry } = finishMatch(run, /** @type {any} */ (result));
    verified.matches.push(/** @type {any} */ (entry));
    for (const key of MATCH_KEYS) {
      if (entry[key] !== claimed[key]) {
        return { ...verified, ...summary(run), difference: differs(`match ${i + 1} ${key}`, claimed[key], entry[key]) };
      }
    }
    for (const key of ['speed', 'clean']) {
      if (entry.bonus[key] !== claimed.bonus[key]) {
        return { ...verified, ...summary(run), difference: differs(`match ${i + 1} ${key} bonus`, claimed.bonus[key], entry.bonus[key]) }; // prettier-ignore
      }
    }
  }
  if (record.end === 'quit') quitRun(run);
  if (run.end !== record.end) return { ...verified, ...summary(run), difference: differs('end', record.end, run.end) };
  if (run.score !== record.score)
    return { ...verified, ...summary(run), difference: differs('score', record.score, run.score) };
  const stats = runStats(run);
  for (const key of Object.keys(stats)) {
    if (stats[key] !== record.stats[key]) {
      return { ...verified, ...summary(run), difference: differs(`stats ${key}`, record.stats[key], stats[key]) };
    }
  }
  return { ...verified, ...summary(run), ok: true };
}

function summary(run) {
  return { score: run.score };
}

function differs(what, claimed, actual) {
  return `${what} is ${JSON.stringify(claimed)} in the record, but replays as ${JSON.stringify(actual)}`;
}
