import { DISPLAY, FLOW, VIEW } from '../config/index.js';
import { placeInBox } from '../layout/manager.js';
import ChainModel, { chainStyle } from './chainModel.js';
import { punchScale } from './motion.js';
import { restyle } from './textStyle.js';

const DEPTH = 60;

/**
 * The chain readout over the player's board: "CHAIN ×3" while a chain of 2 or more goes on, and a
 * moment after. Each step punches in, and longer chains show larger and warmer (SA-15).
 */
export default class ChainView {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.model = new ChainModel();
    this.text = scene.add
      .text(0, 0, '', {
        fontFamily: FLOW.fontFamily,
        fontSize: '24px',
        fontStyle: 'bold',
        color: FLOW.textColor,
        stroke: DISPLAY.backgroundColor,
        strokeThickness: 6,
      })
      .setDepth(DEPTH)
      .setVisible(false);
    this.hidden = false;
    this.reduced = false;
    this.baseSize = 24;
  }

  /** @param {boolean} reduced reduced motion: no punch */
  setReducedMotion(reduced) {
    this.reduced = reduced;
  }

  /** @param {{x: number, y: number, width: number, height: number, size: number}} box */
  place(box) {
    placeInBox(this.text, box);
    this.baseSize = box.size;
    this.show();
  }

  /** Hidden, as at the start of a match. */
  reset() {
    this.model.reset();
    this.show();
  }

  /** @param {import('../core/engine.js').Event[]} events one tick's events of the player's board */
  tick(events) {
    this.model.tick(events);
    this.show();
  }

  /** Hides it whatever the chain does (while paused), or lets it show again. @param {boolean} visible */
  setVisible(visible) {
    this.hidden = !visible;
    this.show();
  }

  show() {
    const { shown } = this.model;
    if (shown > 0) {
      const { size, color } = chainStyle(shown, this.baseSize);
      restyle(this.text, { text: FLOW.hud.chain.replace('{n}', String(shown)), size, color }).setScale(
        punchScale(this.model.punchAge(), VIEW.chainPunch, this.reduced),
      );
    }
    this.text.setVisible(shown > 0 && !this.hidden);
  }
}
