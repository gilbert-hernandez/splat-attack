// The novice (SA-15): a stand-in for a first-time player, used only by `npm run sim -- --novice` to
// check that people can beat the rivals. It plans the falling pair only, rates it like the sparring
// rival, acts slower than it, and on a share of pairs plays a seeded random legal placement other than
// its best. It reads only the board it plays and gives the same per-tick inputs as a player.
import { INPUT } from '../core/engine.js';
import { nextInt, seedRng } from '../core/rng.js';
import { bestOf, greedyInput, meterInput, placements } from './sparring.js';

/**
 * @typedef {object} NoviceSettings
 * @property {number} actEvery at most one move or rotation per this many ticks
 * @property {number} dropDelay ticks in place before soft-dropping
 * @property {number} mistakePercent the share of pairs, out of 100, played at random
 * @property {number} rinseAt Rinse once this much gunk is pending, with a full meter
 * @property {number} bombRows else Bomb once the stack is within this many rows of the top
 */

/**
 * @typedef {object} Novice
 * @property {NoviceSettings} pace
 * @property {number} rng
 * @property {{col: number, orientation: number, value: number} | null} plan
 * @property {boolean} mistake this pair's plan isn't its best
 * @property {number} pairs the board's pair count when the plan was made
 * @property {number} cooldown
 * @property {number} waited
 * @property {number} planned pairs planned
 * @property {number} mistakes of them, pairs played at random
 */

/**
 * A novice's own state. Keep one per board, next to the match.
 * @param {number} seed
 * @param {NoviceSettings} settings
 * @returns {Novice}
 */
export function createNovice(seed, settings) {
  return {
    pace: settings,
    rng: seedRng(seed >>> 0),
    plan: null,
    mistake: false,
    pairs: -1,
    cooldown: 0,
    waited: 0,
    planned: 0,
    mistakes: 0,
  };
}

/** The pair's plan: its best placement, or on a mistake a random other one. */
function planFor(bot, board) {
  const list = placements(board);
  const best = bestOf(list);
  const roll = nextInt(bot.rng, 100);
  bot.rng = roll.rng;
  bot.planned++;
  bot.mistake = false;
  if (roll.value >= bot.pace.mistakePercent || list.length < 2) return best;
  const others = list.filter((p) => p !== best);
  const draw = nextInt(bot.rng, others.length);
  bot.rng = draw.rng;
  bot.mistake = true;
  bot.mistakes++;
  return others[draw.value];
}

/**
 * This tick's input for the novice's board. Call it once per tick, before the board steps.
 * @param {Novice} bot
 * @param {import('../core/engine.js').State} board
 */
export function noviceInput(bot, board) {
  if (board.phase !== 'falling' || !board.pair) return 0;
  if (bot.pairs !== board.pairs) {
    Object.assign(bot, { plan: planFor(bot, board), pairs: board.pairs, cooldown: 0, waited: 0 });
  }
  const input = meterInput(board, bot.pace) || greedyInput(board, bot.plan);
  if (input === INPUT.SOFT_DROP) {
    if (bot.waited < bot.pace.dropDelay) {
      bot.waited++;
      return 0;
    }
    return input;
  }
  if (bot.cooldown > 0) {
    bot.cooldown--;
    return 0;
  }
  bot.cooldown = bot.pace.actEvery - 1;
  return input;
}
