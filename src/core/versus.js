import { RULES } from '../config/rules.js';
import { createState, step } from './engine.js';

// A versus match: two boards from one seed, stepped together. Each board offsets its own pending
// gunk inside its step; what it sends reaches the other board only after both have stepped, so
// neither side moves first. Versus also pays points for gunk made, and from the overtime tick on
// adds growing gunk to both boards on a timer, so a long match can't be farmed.

/** @typedef {null | 'win' | 'loss' | 'draw'} Outcome from the player's side */

/**
 * @typedef {object} Versus
 * @property {number} tick
 * @property {Outcome} outcome
 * @property {import('./engine.js').State[]} boards [player, rival]
 */

/**
 * @param {number} seed unsigned 32-bit integer
 * @param {{startLevel?: number}} [options] both boards' starting level
 * @returns {Versus}
 */
export function createVersus(seed, options = {}) {
  return { tick: 0, outcome: null, boards: [createState(seed, 0, options), createState(seed, 1, options)] };
}

/**
 * Advances both boards one tick, in place, then delivers their attacks and checks for the end.
 * @param {Versus} match
 * @param {number} [playerInput]
 * @param {number} [rivalInput]
 * @returns {import('./engine.js').Event[][]} [player events, rival events]
 */
export function stepVersus(match, playerInput = 0, rivalInput = 0) {
  if (match.outcome !== null) return [[], []];
  match.tick++;
  const [player, rival] = match.boards;
  const events = [step(player, playerInput), step(rival, rivalInput)];
  rival.pending += attackOf(player, events[0]);
  player.pending += attackOf(rival, events[1]);
  overtime(match, events);
  settleOutcome(match);
  return events;
}

/** Pays the board for the gunk its attacks made, cancelled gunk included, and returns what it sent. */
function attackOf(board, events) {
  let sent = 0;
  for (const event of events) {
    if (event.type !== 'attack') continue;
    board.score += event.gunk * RULES.bonus.gunkPoints;
    sent += event.sent;
  }
  return sent;
}

/**
 * Overtime gunk added at this tick: none before the overtime tick or between intervals, then
 * first + step * k at the kth interval after the first, at most max.
 * @param {number} tick
 */
export function overtimeGunk(tick) {
  const { startTick, everyTicks, first, step: growth, max } = RULES.overtime;
  if (tick < startTick || (tick - startTick) % everyTicks !== 0) return 0;
  return Math.min(max, first + growth * ((tick - startTick) / everyTicks));
}

function overtime(match, events) {
  const gunk = overtimeGunk(match.tick);
  if (gunk === 0) return;
  match.boards.forEach((board, side) => {
    if (board.phase === 'over') return;
    board.pending += gunk;
    events[side].push({ type: 'overtime', gunk, pending: board.pending });
  });
}

/** Sets the outcome once a board is over. Exported for debug tools. */
export function settleOutcome(match) {
  const [player, rival] = match.boards.map((board) => board.phase === 'over');
  if (player && rival) match.outcome = 'draw';
  else if (player) match.outcome = 'loss';
  else if (rival) match.outcome = 'win';
}

/**
 * Ends a board at once, as if it had topped out, and settles the outcome. For debug tools only.
 * @param {Versus} match
 * @param {number} side 0 = player, 1 = rival
 */
export function forceTopOut(match, side) {
  if (match.outcome !== null) return;
  Object.assign(match.boards[side], { phase: 'over', pair: null, wait: 0 });
  settleOutcome(match);
}
