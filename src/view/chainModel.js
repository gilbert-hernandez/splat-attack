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
    /** Ticks counted, and the tick of the latest step shown (its punch starts there). */
    this.ticks = 0;
    this.stepTick = 0;
  }

  /** Ticks since the step shown punched in. */
  punchAge() {
    return this.ticks - this.stepTick;
  }

  /** @param {import('../core/engine.js').Event[]} events one tick's events of the player's board */
  tick(events) {
    this.ticks++;
    if (this.shown > 0 && this.hold > 0 && --this.hold === 0) this.shown = 0;
    for (const event of events) {
      if (event.type === 'splat') {
        this.shown = event.chain >= 2 ? event.chain : 0;
        this.hold = -1;
        this.stepTick = this.ticks;
      } else if (event.type === 'chainEnd' && this.shown > 0) {
        this.hold = this.holdTicks;
      }
    }
  }
}

/**
 * The style of the chain readout at a step: its box's size grown by the step's `grow`, and its color
 * (FLOW.chainSteps, the last entry the step reaches).
 * @param {number} step
 * @param {number} baseSize the layout box's size
 */
export function chainStyle(step, baseSize, steps = FLOW.chainSteps) {
  let style = steps[0];
  for (const s of steps) if (step >= s.from) style = s;
  return { size: baseSize + style.grow, color: style.color };
}
