import { rivalInput } from '../ai/rival.js';
import { step } from '../core/engine.js';
import { createReplay, isOver, recordInput } from '../core/replay.js';
import { stepVersus } from '../core/versus.js';
import { createMatch, createTally, finishMatch, nextMatch, quitRun, tallyEvents } from './run.js';

// Plays a whole run headless, with a bot on the player's side: for the stored run, the farming check
// and tests. Ticks run as in the game's MatchRunner: the rival reads both boards before the tick.

/**
 * @typedef {(board: import('../core/engine.js').State, opponent: import('../core/engine.js').State | null)
 *   => number} PlayerInput
 */

/**
 * @typedef {object} PlayOptions
 * @property {number} [maxMatches] stop (quit) before starting more matches than this
 * @property {number} [maxTicks] quit a match that runs this long
 * @property {(match: any, events: import('../core/engine.js').Event[][], setup: import('./run.js').MatchSetup) => void} [onTick]
 * @property {(match: any) => void} [beforeTick] called before each tick, e.g. to withhold attacks
 */

/**
 * Plays a run to its end, or until a limit quits it.
 * @param {import('./run.js').Run} run
 * @param {(setup: import('./run.js').MatchSetup) => PlayerInput} makePlayer a fresh player per match
 * @param {PlayOptions} [options]
 * @returns {import('./run.js').Run}
 */
export function playRun(
  run,
  makePlayer,
  { maxMatches = Infinity, maxTicks = 60000, onTick = () => {}, beforeTick = () => {} } = {},
) {
  while (run.end === null) {
    if (run.matches.length >= maxMatches) {
      quitRun(run);
      break;
    }
    const setup = nextMatch(run);
    const { match, bot } = createMatch(setup);
    const versus = 'boards' in match;
    const board = versus ? match.boards[0] : match;
    const player = makePlayer(setup);
    const replay = createReplay(setup.seed);
    const tally = createTally();
    while (!isOver(match) && match.tick < maxTicks) {
      beforeTick(match);
      const input = player(board, versus ? match.boards[1] : null);
      recordInput(replay, match, input);
      const events = versus
        ? stepVersus(match, input, rivalInput(/** @type {any} */ (bot), match.boards[1], board))
        : [step(board, input)];
      tallyEvents(tally, events[0]);
      onTick(match, events, setup);
    }
    if (!isOver(match)) {
      quitRun(run);
      break;
    }
    const outcome = versus ? match.outcome : null;
    finishMatch(run, { board, outcome, ticks: match.tick, inputs: replay.inputs, ...tally });
  }
  return run;
}
