import { DISPLAY, FLOW, VIEW } from '../config/index.js';
import PopupModel from './popupModel.js';
import { restyle } from './textStyle.js';

/** Draws the player's score popups over its board (SA-15), from a small pool of texts. */
export default class PopupView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./BoardView.js').default} board the player's board
   * @param {(points: number) => string} format the score format
   */
  constructor(scene, board, format) {
    this.board = board;
    this.model = new PopupModel(format);
    this.reduced = false;
    this.hidden = false;
    this.texts = Array.from({ length: VIEW.popups.max }, () =>
      scene.add
        .text(0, 0, '', {
          fontFamily: FLOW.fontFamily,
          fontSize: '16px',
          color: FLOW.textColor,
          stroke: DISPLAY.backgroundColor,
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(VIEW.popups.depth)
        .setVisible(false),
    );
  }

  /** None showing, as a match starts. */
  reset() {
    this.model.reset();
    this.draw();
  }

  /** @param {import('../core/engine.js').Event[]} events the player's events this tick */
  tick(events) {
    this.model.tick(events);
  }

  /** @param {boolean} reduced */
  setReducedMotion(reduced) {
    this.reduced = reduced;
  }

  /** @param {boolean} visible */
  setVisible(visible) {
    this.hidden = !visible;
    this.draw();
  }

  draw() {
    const popups = this.hidden ? [] : this.model.draw(this.reduced);
    this.texts.forEach((text, i) => {
      const popup = popups[i];
      text.setVisible(Boolean(popup));
      if (!popup) return;
      restyle(text, { text: popup.text, size: popup.size })
        .setPosition(this.board.left(popup.col), this.board.top(popup.row) - popup.rise)
        .setAlpha(popup.alpha);
    });
  }

  /** The texts showing now, for tests. */
  shown() {
    return this.texts.filter((t) => t.visible).map((t) => t.text);
  }
}
