import { VIEW } from '../config/view.js';

/**
 * @typedef {object} Popup
 * @property {string} text e.g. '+1,240'
 * @property {number} col where it rises from, in board cells (a cell's center is col + 0.5)
 * @property {number} row
 * @property {number} size font size in pixels
 * @property {number} start the tick it started on
 */

/** The text size for a step's points: the last tier the points reach. */
export function popupSize(points, tiers = VIEW.popups.tiers) {
  let size = tiers[0].size;
  for (const tier of tiers) if (points >= tier.points) size = tier.size;
  return size;
}

/**
 * The player's score popups (SA-15), from the player's splat events one tick at a time: each chain
 * step's points rise from its groups' center and fade. Counted in ticks, and it only reads events.
 */
export default class PopupModel {
  /**
   * @param {(points: number) => string} format the score format (the match's, passed in: the view
   *   doesn't import match code)
   * @param {typeof VIEW.popups} [config]
   */
  constructor(format, config = VIEW.popups) {
    this.format = format;
    this.config = config;
    this.reset();
  }

  /** None showing, as a match starts. */
  reset() {
    this.ticks = 0;
    /** @type {Popup[]} */
    this.popups = [];
  }

  /** @param {import('../core/engine.js').Event[]} events the player's events this tick */
  tick(events) {
    this.ticks++;
    this.popups = this.popups.filter((p) => this.ticks - p.start < this.config.ticks);
    for (const event of events) {
      if (event.type !== 'splat' || event.points <= 0) continue;
      const cells = event.groups.flatMap((g) => g.cells);
      if (cells.length === 0) continue;
      const col = cells.reduce((sum, c) => sum + c.col, 0) / cells.length + 0.5;
      const row = cells.reduce((sum, c) => sum + c.row, 0) / cells.length + 0.5;
      this.popups.push({
        text: `+${this.format(event.points)}`,
        col,
        row,
        size: popupSize(event.points, this.config.tiers),
        start: this.ticks,
      });
      if (this.popups.length > this.config.max) this.popups.shift();
    }
  }

  /**
   * The popups to draw now, with how far each has risen (pixels) and its alpha.
   * @param {boolean} [reduced] reduced motion: they don't rise
   */
  draw(reduced = false) {
    const { ticks, rise, fadeTicks } = this.config;
    return this.popups.map((p) => {
      const age = this.ticks - p.start;
      const left = ticks - age;
      return {
        ...p,
        rise: reduced ? 0 : Math.round((rise * age) / ticks),
        alpha: left >= fadeTicks ? 1 : Math.max(0, left / fadeTicks),
      };
    });
  }
}
