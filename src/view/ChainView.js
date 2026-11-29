import { DISPLAY, FLOW } from '../config/index.js';
import { placeInBox } from '../layout/manager.js';
import ChainModel from './chainModel.js';

const DEPTH = 60;

/** The chain readout over the player's board: "CHAIN ×3" while a chain of 2 or more goes on, and a moment after. */
export default class ChainView {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.model = new ChainModel();
    this.text = scene.add
      .text(0, 0, '', {
        fontFamily: FLOW.fontFamily,
        fontSize: '28px',
        fontStyle: 'bold',
        color: FLOW.textColor,
        stroke: DISPLAY.backgroundColor,
        strokeThickness: 6,
      })
      .setDepth(DEPTH)
      .setVisible(false);
    this.hidden = false;
  }

  /** @param {{x: number, y: number, width: number, height: number, size: number}} box */
  place(box) {
    placeInBox(this.text, box);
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
    if (shown > 0) this.text.setText(FLOW.hud.chain.replace('{n}', String(shown)));
    this.text.setVisible(shown > 0 && !this.hidden);
  }
}
