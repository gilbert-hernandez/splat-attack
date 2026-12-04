import { VIEW } from '../config/view.js';

/**
 * The rival's inspiration tell, worked out from its mood one tick at a time (SA-15): a callout for a
 * while after each bout starts, and a label pulse for as long as the bout lasts. Counted in ticks, so a
 * pause freezes it. It only reads the mood.
 */
export default class InspireModel {
  constructor(config = VIEW.inspire) {
    this.config = config;
    this.reset();
  }

  /** Nothing showing, as a match starts. */
  reset() {
    this.ticks = 0;
    this.inspired = false;
    /** The tick the latest bout started on, or null before the first. */
    this.started = null;
  }

  /** @param {boolean} inspired the rival's mood after this tick */
  tick(inspired) {
    this.ticks++;
    if (inspired && !this.inspired) this.started = this.ticks;
    this.inspired = inspired;
  }

  /** Ticks since the latest bout started, or null when the callout isn't showing. */
  calloutAge() {
    if (this.started === null) return null;
    const age = this.ticks - this.started;
    return age < this.config.calloutTicks ? age : null;
  }

  /** Ticks into the label's pulse, or null when the rival isn't inspired. */
  pulseAge() {
    return this.inspired && this.started !== null ? this.ticks - this.started : null;
  }
}
