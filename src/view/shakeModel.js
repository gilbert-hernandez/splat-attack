import { VIEW } from '../config/view.js';

/**
 * The match view's shake (SA-15), worked out from the player's events one tick at a time. A new shake
 * raises the strength to at least its own, never past the most; the strength then fades to 0 over the
 * configured ticks. Offsets come from a fixed pattern keyed on the tick, in whole pixels, so the same
 * ticks always shake the same way. It only reads events.
 */
export default class ShakeModel {
  constructor(config = VIEW.shake) {
    this.config = config;
    this.reset();
  }

  /** Still, as a match starts. */
  reset() {
    this.ticks = 0;
    /** The strength the current shake started at, and the tick it started on. */
    this.peak = 0;
    this.started = 0;
  }

  /** The strength now, in pixels: the peak faded over `config.ticks`. */
  strength() {
    const age = this.ticks - this.started;
    if (this.peak <= 0 || age >= this.config.ticks) return 0;
    return (this.peak * (this.config.ticks - age)) / this.config.ticks;
  }

  /** Starts a shake of `amount` pixels unless a stronger one is still going. */
  raise(amount) {
    const capped = Math.min(amount, this.config.max);
    if (capped > this.strength()) {
      this.peak = capped;
      this.started = this.ticks;
    }
  }

  /**
   * @param {import('../core/engine.js').Event[]} events the player's events this tick
   * @param {boolean} [reduced] reduced motion: nothing shakes
   */
  tick(events, reduced = false) {
    this.ticks++;
    if (reduced) {
      this.peak = 0;
      return;
    }
    const { strengths } = this.config;
    for (const event of events) {
      if (event.type === 'drop' && event.cells.length > 0) {
        this.raise(Math.min(strengths.dropMax, strengths.drop + Math.floor(event.cells.length / strengths.dropPer)));
      } else if (event.type === 'bomb' && event.cells.length > 0) this.raise(strengths.bomb);
      else if (event.type === 'splat' && event.chain >= strengths.chainFrom)
        this.raise(event.chain + strengths.chainAdd);
      else if (event.type === 'over') this.raise(strengths.over);
    }
  }

  /** This tick's offset in whole pixels: {x: 0, y: 0} when still. */
  offset() {
    const size = this.strength();
    if (size <= 0) return { x: 0, y: 0 };
    const { pattern } = this.config;
    const [dx, dy] = pattern[this.ticks % pattern.length];
    return { x: Math.round(dx * size) || 0, y: Math.round(dy * size) || 0 };
  }
}
