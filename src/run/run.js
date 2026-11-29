import { createRival } from '../ai/rival.js';
import { RIVALS } from '../config/rivals.js';
import { RULES } from '../config/rules.js';
import { winBonus } from '../core/bonus.js';
import { createState } from '../core/engine.js';
import { deriveSeed } from '../core/rng.js';
import { createVersus } from '../core/versus.js';

// A run: Ladder is matches against the CPU rivals in laps until the first loss or draw; Endless is
// one solo match. The browser and `npm run verify` both score runs here, so they can't disagree.
// Run state is plain JSON data.

/** @typedef {'ladder' | 'endless'} Mode */
/** @typedef {'loss' | 'draw' | 'topout' | 'quit'} End */

/**
 * @typedef {object} RunMatch a finished match, as a run record keeps it
 * @property {number | null} rival the rival's number (null in Endless)
 * @property {number} lap from 1
 * @property {'win' | 'loss' | 'draw' | 'topout'} outcome
 * @property {number} points splat points
 * @property {number} gunkPoints points for gunk made (Ladder)
 * @property {import('../core/bonus.js').Bonus} bonus zero unless a Ladder win
 * @property {number} ticks
 * @property {number[][]} inputs the player's inputs, run-length encoded
 */

/**
 * @typedef {object} Run
 * @property {Mode} mode
 * @property {number} seed
 * @property {number} lap the lap of the next (or current) match
 * @property {number | null} rival the next (or current) rival's number (null in Endless)
 * @property {number} score
 * @property {RunMatch[]} matches
 * @property {End | null} end null while the run goes on
 * @property {boolean} recordable false once a debug tool edited a match
 * @property {{longestChain: number, gunkSent: number}} stats
 */

/**
 * @typedef {object} MatchSetup
 * @property {number} index the match's number in the run, from 0
 * @property {number} seed
 * @property {number} lap
 * @property {number | null} rival
 * @property {number} startLevel
 */

/**
 * What a match tells the run when it ends.
 * @typedef {object} MatchResult
 * @property {import('../core/engine.js').State} board the player's board as the match ended
 * @property {import('../core/versus.js').Outcome} outcome null in Endless
 * @property {number} ticks
 * @property {number[][]} inputs the player's inputs
 * @property {number} longestChain
 * @property {number} gunk all gunk the player's attacks made, cancelled included
 */

/** @param {unknown} mode */
export function isMode(mode) {
  return mode === 'ladder' || mode === 'endless';
}

/**
 * @param {Mode} mode
 * @param {number} seed unsigned 32-bit integer
 * @returns {Run}
 */
export function createRun(mode, seed) {
  if (!isMode(mode)) throw new Error(`Unknown mode: ${String(mode)}`);
  deriveSeed(seed, 0);
  return {
    mode,
    seed,
    lap: 1,
    rival: mode === 'ladder' ? 1 : null,
    score: 0,
    matches: [],
    end: null,
    recordable: true,
    stats: { longestChain: 0, gunkSent: 0 },
  };
}

/**
 * The run's next match.
 * @param {Run} run
 * @returns {MatchSetup}
 */
export function nextMatch(run) {
  if (run.end !== null) throw new Error('The run is over');
  const index = run.matches.length;
  const startLevel = run.mode === 'ladder' ? 1 + RULES.ladder.levelsPerLap * (run.lap - 1) : 1;
  return { index, seed: deriveSeed(run.seed, index), lap: run.lap, rival: run.rival, startLevel };
}

/**
 * The engine state and the rival for a match: a versus match and its CPU rival in Ladder, a board
 * and no rival in Endless.
 * @param {MatchSetup} setup
 */
export function createMatch({ seed, lap, rival, startLevel }) {
  if (rival === null) return { match: createState(seed, 0, { startLevel }), bot: null };
  return { match: createVersus(seed, { startLevel }), bot: createRival(`rival${rival}`, seed, { lap }) };
}

/** A fresh event tally for a match: what the run needs that the state doesn't keep. */
export function createTally() {
  return { longestChain: 0, gunk: 0 };
}

/**
 * Adds one tick of the player's events to a tally.
 * @param {{longestChain: number, gunk: number}} tally
 * @param {import('../core/engine.js').Event[]} events
 */
export function tallyEvents(tally, events) {
  for (const event of events) {
    if (event.type === 'splat') tally.longestChain = Math.max(tally.longestChain, event.chain);
    if (event.type === 'attack') tally.gunk += event.gunk;
  }
}

/**
 * Scores a finished match into the run, then moves it on: after a Ladder win to the next rival (and
 * after the last rival to the next lap); after a loss, a draw or an Endless top-out the run is over.
 * @param {Run} run
 * @param {MatchResult} result
 * @returns {RunMatch} the match as recorded
 */
export function finishMatch(run, { board, outcome, ticks, inputs, longestChain, gunk }) {
  if (run.end !== null) throw new Error('The run is over');
  const ladder = run.mode === 'ladder';
  if (ladder ? outcome === null : outcome !== null) throw new Error(`A ${run.mode} match can't end as ${outcome}`);
  const gunkPoints = ladder ? gunk * RULES.bonus.gunkPoints : 0;
  const win = outcome === 'win';
  /** @type {RunMatch} */
  const entry = {
    rival: run.rival,
    lap: run.lap,
    outcome: outcome ?? 'topout',
    points: board.score - gunkPoints,
    gunkPoints,
    bonus: win ? winBonus(board, ticks, run.lap) : { speed: 0, clean: 0 },
    ticks,
    inputs,
  };
  run.matches.push(entry);
  run.score += entry.points + entry.gunkPoints + entry.bonus.speed + entry.bonus.clean;
  run.stats.longestChain = Math.max(run.stats.longestChain, longestChain);
  run.stats.gunkSent += gunk;
  if (!win) {
    run.end = /** @type {End} */ (entry.outcome);
  } else if (run.rival === RIVALS.length) {
    run.rival = 1;
    run.lap++;
  } else {
    run.rival = /** @type {number} */ (run.rival) + 1;
  }
  return entry;
}

/**
 * Ends the run where it is: a match in progress adds nothing. Does nothing to a run that's over.
 * @param {Run} run
 */
export function quitRun(run) {
  if (run.end === null) run.end = 'quit';
}

/**
 * Marks the run as edited by a debug tool: it can't be recorded or set a best.
 * @param {Run} run
 */
export function markEdited(run) {
  run.recordable = false;
}

/**
 * The run's totals for the result and the record.
 * @param {Run} run
 */
export function runStats(run) {
  const { matches } = run;
  return {
    matches: matches.length,
    laps: matches.length > 0 ? matches[matches.length - 1].lap : 0,
    longestChain: run.stats.longestChain,
    gunkSent: run.stats.gunkSent,
    ticks: matches.reduce((sum, m) => sum + m.ticks, 0),
  };
}

/**
 * Where a run's score came from, summed over its finished matches. The parts add up to `total`,
 * which is the run score.
 * @param {{matches: RunMatch[]}} run a run, or a run record
 */
export function runBreakdown({ matches }) {
  const sum = { points: 0, gunkPoints: 0, speed: 0, clean: 0, total: 0 };
  for (const match of matches) {
    sum.points += match.points;
    sum.gunkPoints += match.gunkPoints;
    sum.speed += match.bonus.speed;
    sum.clean += match.bonus.clean;
  }
  sum.total = sum.points + sum.gunkPoints + sum.speed + sum.clean;
  return sum;
}
