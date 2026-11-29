import { FLOW } from '../config/index.js';

/**
 * When the chain readout shows, worked out from the player's events one tick at a time. It shows from
 * a chain's second step, follows each step, and hides `FLOW.chainHoldTicks` ticks after the chain
 * ends. It only moves when ticks run, so a pause freezes it.
 */
export default class ChainModel {
  constructor(holdTicks = FLOW.chainHoldTicks) {
    this.holdTicks = holdTicks;
    this.reset();
  }

  /** Hidden, as at the start of a match. */
  reset() {
    /** The chain step shown, or 0 when hidden. */
    this.shown = 0;
    /** Ticks left before hiding once the chain ended, or -1 while it goes on. */
    this.hold = -1;
  }

  /** @param {import('../core/engine.js').Event[]} events one tick's events of the player's board */
  tick(events) {
    if (this.shown > 0 && this.hold > 0 && --this.hold === 0) this.shown = 0;
    for (const event of events) {
      if (event.type === 'splat') {
        this.shown = event.chain >= 2 ? event.chain : 0;
        this.hold = -1;
      } else if (event.type === 'chainEnd' && this.shown > 0) {
        this.hold = this.holdTicks;
      }
    }
  }
}
