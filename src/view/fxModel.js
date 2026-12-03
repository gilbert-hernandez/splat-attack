import { COLORS, asset } from '../assets/manifest.js';
import { VIEW } from '../config/view.js';

/**
 * Where an effect sits: a point in board cells (col, row as in the grid, hidden rows included, so a
 * cell's center is col + 0.5, row + 0.5), or the middle of a board or of its pending strip.
 * @typedef {{side: number, place: 'cell', col: number, row: number}
 *   | {side: number, place: 'board' | 'pending'}} Anchor
 */

/**
 * @typedef {object} Effect
 * @property {string} key
 * @property {number} start the tick it started on
 * @property {number} life ticks it shows for
 * @property {number} frameTicks
 * @property {number} frames
 * @property {boolean} loop
 * @property {Anchor} at where it starts
 * @property {Anchor} [to] where it flies to, over its life
 * @property {number | null} tint
 */

const colorOf = (color) => VIEW.paintColors[COLORS[color - 1].name];

/** The mean of some cells' centers. */
function center(cells) {
  const col = cells.reduce((sum, c) => sum + c.col, 0) / cells.length + 0.5;
  const row = cells.reduce((sum, c) => sum + c.row, 0) / cells.length + 0.5;
  return { col, row };
}

/** The center of some cells' bounding box. */
function boxCenter(cells) {
  const cols = cells.map((c) => c.col);
  const rows = cells.map((c) => c.row);
  return { col: (Math.min(...cols) + Math.max(...cols) + 1) / 2, row: (Math.min(...rows) + Math.max(...rows) + 1) / 2 };
}

/**
 * The match's effects, from both boards' events. Pure and counted in ticks: it never reads the clock,
 * so effects freeze while no ticks run, and it never changes the match.
 */
export default class FxModel {
  /** @param {{paints: number[]}} options each side's paint color, which tints its attack */
  constructor({ paints }) {
    this.paints = paints;
    this.ticks = 0;
    /** @type {Effect[]} */
    this.effects = [];
  }

  /**
   * Runs one tick: drops finished effects, then starts the ones this tick's events call for.
   * @param {import('../core/engine.js').Event[][]} sides each board's events this tick; one in a solo match
   */
  tick(sides) {
    this.ticks++;
    this.effects = this.effects.filter((e) => this.ticks - e.start < e.life);
    sides.forEach((events, side) => {
      for (const event of events ?? []) this.start(event, side, sides.length);
    });
  }

  /** @param {import('../core/engine.js').Event} event */
  start(event, side, boards) {
    switch (event.type) {
      case 'splat': {
        for (const { color, cells } of event.groups) {
          for (const { col, row } of cells) {
            this.add(
              'fx_burst',
              VIEW.fxFrameTicks.burst,
              { side, place: 'cell', col: col + 0.5, row: row + 0.5 },
              colorOf(color),
            );
          }
        }
        if (event.chain >= 2) {
          const at = center(event.groups.flatMap((g) => g.cells));
          this.add('fx_chain', VIEW.fxFrameTicks.chain, { side, place: 'cell', ...at }, null);
        }
        break;
      }
      case 'attack':
        if (event.sent > 0 && boards > 1) {
          const effect = this.add('fx_attack', VIEW.fxFrameTicks.attack, { side, place: 'board' }, this.paints[side]);
          effect.to = { side: 1 - side, place: 'pending' };
          effect.life = VIEW.attackFlightTicks;
          effect.loop = true;
        }
        break;
      case 'rinse':
        this.add('fx_rinse', VIEW.fxFrameTicks.rinse, { side, place: 'pending' }, null);
        break;
      case 'bomb':
        if (event.cells.length > 0) {
          const at = boxCenter(event.cells);
          this.add('fx_bomb', VIEW.fxFrameTicks.bomb, { side, place: 'cell', ...at }, colorOf(event.color));
        }
        break;
      default:
    }
  }

  /** @returns {Effect} */
  add(key, frameTicks, at, tint) {
    const { frames } = asset(key);
    const effect = { key, start: this.ticks, life: frames * frameTicks, frameTicks, frames, loop: false, at, tint };
    this.effects.push(effect);
    return effect;
  }

  /**
   * The effects to draw now, each with its frame and, for one in flight, how far along it is (0 to 1).
   * @returns {{key: string, frame: number, at: Anchor, to?: Anchor, progress: number, tint: number | null}[]}
   */
  draw() {
    return this.effects.map(({ key, start, life, frameTicks, frames, loop, at, to, tint }) => {
      const age = this.ticks - start;
      const step = Math.floor(age / frameTicks);
      return {
        key,
        frame: loop ? step % frames : Math.min(step, frames - 1),
        at,
        ...(to ? { to } : {}),
        progress: life > 1 ? age / (life - 1) : 1,
        tint,
      };
    });
  }

  /** Clears every effect, as a new match starts. */
  reset() {
    this.ticks = 0;
    this.effects = [];
  }
}

/**
 * A flying effect's point between two screen points, and whether its art (which points right) is
 * flipped to point the way it flies.
 * @param {{x: number, y: number}} from
 * @param {{x: number, y: number}} to
 * @param {number} progress 0 to 1
 */
export function flightPoint(from, to, progress) {
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    flip: to.x < from.x,
  };
}
