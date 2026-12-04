import { BOARD, DISPLAY, FLOW, RULES, VIEW } from '../config/index.js';
import InspireModel from './inspireModel.js';
import { punchScale, pulseAlpha } from './motion.js';
import { restyle } from './textStyle.js';

const hex = (color) => `#${color.toString(16).padStart(6, '0')}`;

/**
 * Shows the rival's bouts of inspiration (SA-15): "INSPIRED!" over its board as a bout starts, and its
 * label tinted its paint color and pulsing while the bout lasts. Hidden with the boards under Pause.
 */
export default class InspireView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./BoardView.js').default} board the rival's board
   * @param {Phaser.GameObjects.Text} label the rival label
   */
  constructor(scene, board, label) {
    this.board = board;
    this.label = label;
    this.model = new InspireModel();
    this.reduced = false;
    this.hidden = false;
    this.paint = 0xffffff;
    /** @type {string | null} the color last set on the rival label */
    this.labelColor = null;
    /** The board scale the callout's size was fitted to. */
    this.fittedScale = 0;
    this.text = scene.add
      .text(0, 0, FLOW.inspired, {
        fontFamily: FLOW.fontFamily,
        fontSize: `${VIEW.inspire.sizes[0]}px`,
        color: FLOW.textColor,
        stroke: DISPLAY.backgroundColor,
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(VIEW.inspire.depth)
      .setVisible(false);
  }

  /** Nothing showing, as a match against this paint color starts. @param {number} paint */
  reset(paint) {
    this.paint = paint;
    this.model.reset();
    this.draw();
  }

  /** @param {boolean} inspired the rival's mood after this tick */
  tick(inspired) {
    this.model.tick(inspired);
  }

  /** @param {boolean} reduced reduced motion: no punch */
  setReducedMotion(reduced) {
    this.reduced = reduced;
  }

  /** @param {boolean} visible */
  setVisible(visible) {
    this.hidden = !visible;
    this.draw();
  }

  /** The callout's size: the first configured size whose text fits the board's width. */
  fitSize() {
    // Worked out again only when the board's scale changes (a new layout).
    if (this.fittedScale === this.board.scale) return parseFloat(String(this.text.style.fontSize));
    this.fittedScale = this.board.scale;
    const width = BOARD.columns * BOARD.cell * this.board.scale;
    const { sizes } = VIEW.inspire;
    for (const size of sizes) {
      this.text.setFontSize(size);
      if (this.text.width <= width) return size;
    }
    return sizes[sizes.length - 1];
  }

  draw() {
    const age = this.model.calloutAge();
    const showing = age !== null && !this.hidden;
    this.text.setVisible(showing);
    if (showing) {
      this.fitSize();
      const row = RULES.hiddenRows + BOARD.rows * VIEW.inspire.rowFraction;
      restyle(this.text, { color: hex(this.paint) })
        .setPosition(this.board.left(BOARD.columns / 2), this.board.top(row))
        .setScale(punchScale(age, VIEW.inspire.punch, this.reduced));
    }
    const pulse = this.model.pulseAge();
    // A new color redraws the text, so it's only set when it changes.
    const color = pulse === null ? FLOW.textColor : hex(this.paint);
    if (color !== this.labelColor) {
      this.labelColor = color;
      this.label.setColor(color);
    }
    this.label.setAlpha(pulse === null ? 1 : pulseAlpha(pulse, VIEW.inspire.pulse));
  }

  /** The rival label's color now, for tests. */
  labelTint() {
    return this.labelColor ?? FLOW.textColor;
  }

  /** True while the callout shows, for tests. */
  showing() {
    return this.text.visible;
  }
}
