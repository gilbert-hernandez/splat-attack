import { RULES } from '../config/rules.js';
import { COLUMNS, EMPTY } from './grid.js';

// The Ladder's win bonus: a speed part that shrinks as the match goes on, and a clean part for each
// empty visible cell. Later laps raise both by bonusLapPercent per lap.

/**
 * @typedef {object} Bonus
 * @property {number} speed
 * @property {number} clean
 */

/**
 * Empty visible cells of a board.
 * @param {number[]} grid
 */
export function emptyVisibleCells(grid) {
  let empty = 0;
  for (let i = RULES.hiddenRows * COLUMNS; i < grid.length; i++) if (grid[i] === EMPTY) empty++;
  return empty;
}

/**
 * The bonus for winning with this board after this many ticks, in this lap.
 * @param {{grid: number[]}} board the winner's board as the match ended
 * @param {number} ticks match length
 * @param {number} lap from 1
 * @returns {Bonus}
 */
export function winBonus({ grid }, ticks, lap) {
  const { speedPoints, speedDecay, decayTicks, cleanPoints } = RULES.bonus;
  const percent = 100 + RULES.ladder.bonusLapPercent * (lap - 1);
  const speed = Math.max(0, speedPoints - speedDecay * Math.floor(ticks / decayTicks));
  const clean = cleanPoints * emptyVisibleCells(grid);
  return { speed: Math.floor((speed * percent) / 100), clean: Math.floor((clean * percent) / 100) };
}
