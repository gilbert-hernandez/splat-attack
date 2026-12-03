import { BOARD, RIVALS, RULES, VIEW } from '../config/index.js';
import FxModel, { flightPoint } from './fxModel.js';
import SpritePool from './SpritePool.js';

/**
 * Draws the match's effects over the boards, at each board's scale. Effects on a board use that
 * board's cells; the attack glob flies across the screen between boards.
 */
export default class FxView {
  /**
   * @param {Phaser.Scene} scene
   * @param {{boards: import('./BoardView.js').default[], pending: import('./PendingView.js').default[] | null}} parts
   */
  constructor(scene, { boards, pending }) {
    this.boards = boards;
    this.pending = pending;
    this.pool = new SpritePool(scene, { depth: VIEW.fxDepth, origin: 0.5 });
    this.model = new FxModel({ paints: [VIEW.playerPaintColor, VIEW.playerPaintColor] });
    this.hidden = false;
  }

  /** Starts a match with no effect showing. @param {number} rival the Ladder rival, which paints its attacks */
  reset(rival = 1) {
    this.model = new FxModel({ paints: [VIEW.playerPaintColor, RIVALS[rival - 1].paintColor] });
    this.draw();
  }

  /** @param {import('../core/engine.js').Event[][]} sides */
  tick(sides) {
    this.model.tick(sides);
  }

  /** @param {boolean} visible */
  setVisible(visible) {
    this.hidden = !visible;
    this.draw();
  }

  /**
   * An anchor's screen point and the scale of the board it belongs to.
   * @param {import('./fxModel.js').Anchor} anchor
   */
  resolve(anchor) {
    const board = this.boards[anchor.side];
    const { scale } = board;
    if (anchor.place === 'cell') return { x: board.left(anchor.col), y: board.top(anchor.row), scale };
    const strip = this.pending?.[anchor.side].rect;
    if (anchor.place === 'pending' && strip && strip.width > 0) {
      return { x: strip.x + strip.width / 2, y: strip.y + strip.height / 2, scale };
    }
    // The board's middle; also a solo board's stand-in for the pending strip it doesn't have.
    const row = anchor.place === 'pending' ? RULES.hiddenRows : RULES.hiddenRows + BOARD.rows / 2;
    return { x: board.left(BOARD.columns / 2), y: board.top(row), scale };
  }

  draw() {
    this.pool.begin();
    if (!this.hidden) {
      for (const { key, frame, at, to, progress, tint } of this.model.draw()) {
        const from = this.resolve(at);
        let { x, y } = from;
        let flip = false;
        if (to) ({ x, y, flip } = flightPoint(from, this.resolve(to), progress));
        const sprite = this.pool.place(x, y, key, frame, from.scale).setFlipX(flip);
        if (tint === null) sprite.clearTint();
        else sprite.setTint(tint);
      }
    }
    this.pool.end();
  }

  /** The sprites drawn now. */
  active() {
    return this.pool.active();
  }
}
