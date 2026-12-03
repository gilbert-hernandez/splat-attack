import { VIEW } from '../config/index.js';
import PortraitModel, { endReactions } from './portraitModel.js';

/**
 * Kit and, in Ladder, the rival, each in its layout box. A side with no box (portrait screens) shows
 * nothing. Portraits are drawn as delivered, never flipped.
 */
export default class PortraitView {
  /**
   * @param {Phaser.Scene} scene
   * @param {boolean} versus whether there is a rival
   */
  constructor(scene, versus) {
    this.sprites = (versus ? [0, 1] : [0]).map(() =>
      scene.add.sprite(0, 0, 'char_player_idle', 0).setOrigin(0).setDepth(VIEW.portraitDepth).setVisible(false),
    );
    /** @type {({x: number, y: number, scale: number} | undefined)[]} */
    this.boxes = [];
    this.models = [new PortraitModel('player')];
    this.hidden = false;
    this.ended = false;
  }

  /** A new match: Kit and this rival idle. @param {number} rival */
  reset(rival) {
    this.models = this.sprites.map((_, side) => new PortraitModel(side === 0 ? 'player' : `rival${rival}`));
    this.ended = false;
    this.draw();
  }

  /** @param {({x: number, y: number, scale: number} | undefined)[]} boxes each side's box, if it has one */
  place(boxes) {
    this.boxes = boxes;
    this.draw();
  }

  /** @param {import('../core/engine.js').Event[][]} sides */
  tick(sides) {
    this.models.forEach((model, side) => model.tick(sides[side]));
  }

  /** The match ended: winner and loser react, and hold. @param {'win' | 'loss' | 'draw' | null} outcome */
  end(outcome) {
    if (this.ended) return;
    this.ended = true;
    endReactions(outcome).forEach((anim, side) => this.models[side]?.play(anim));
  }

  /** @param {boolean} visible */
  setVisible(visible) {
    this.hidden = !visible;
    this.draw();
  }

  draw() {
    this.sprites.forEach((sprite, side) => {
      const box = this.boxes[side];
      const model = this.models[side];
      if (!box || !model || this.hidden) {
        sprite.setVisible(false);
        return;
      }
      const { key, frame } = model.draw();
      sprite.setTexture(key, frame).setPosition(box.x, box.y).setScale(box.scale).setVisible(true);
    });
  }
}
