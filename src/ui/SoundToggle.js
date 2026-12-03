import Phaser from 'phaser';
import { MUTE_CHANGED, getSfx } from '../audio/Sfx.js';
import { AUDIO, FLOW } from '../config/index.js';
import { placeText } from '../layout/manager.js';
import PressRule from './pressRule.js';

/** The toggle's words for a mute state. */
export const soundLabel = (muted) => (muted ? AUDIO.toggle.off : AUDIO.toggle.on);

/**
 * The SOUND ON / SOUND OFF toggle on Title and Pause (SA-16): outlined text that mutes or unmutes when
 * clicked or tapped, and follows mute changes from the M key. Presses work like buttons (one pointer,
 * released on it, cancelled touches ignored); its tap area reaches `pad` past the text.
 */
export default class SoundToggle {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    const sfx = getSfx(scene);
    this.text = scene.add
      .text(0, 0, soundLabel(sfx.muted), {
        fontFamily: FLOW.fontFamily,
        color: FLOW.mutedColor,
        ...FLOW.textStroke,
      })
      .setInteractive(new Phaser.Geom.Rectangle(), Phaser.Geom.Rectangle.Contains);
    this.text.input.cursor = 'pointer';
    this.pad = 0;
    this.press = new PressRule(scene, this.text, {
      onRelease: () => {
        sfx.toggleMuted();
        // Heard when sound comes back on; a muted request plays nothing anyway.
        sfx.play('ui-click');
      },
      onChange: () => this.text.setColor(this.press?.hover || this.press?.pressed ? FLOW.textColor : FLOW.mutedColor),
    });
    const follow = (muted) => {
      this.text.setText(soundLabel(muted));
      this.fitHitArea();
    };
    sfx.on(MUTE_CHANGED, follow);
    scene.events.once('shutdown', () => {
      sfx.off(MUTE_CHANGED, follow);
      this.press.destroy();
    });
  }

  /**
   * Moves it, with its size, anchor and tap padding from the layout. A press in progress is dropped.
   * @param {{x: number, y: number, size: number, originX: number, pad: number}} place
   */
  place(place) {
    placeText(this.text, place);
    this.text.setOrigin(place.originX, 0.5);
    this.pad = place.pad;
    this.fitHitArea();
    this.press.reset();
  }

  /** The tap area: the text's bounds plus `pad` on every side, in the text's own coordinates. */
  fitHitArea() {
    const { width, height } = this.text;
    /** @type {Phaser.Geom.Rectangle} */ (this.text.input.hitArea).setTo(
      -this.pad,
      -this.pad,
      width + 2 * this.pad,
      height + 2 * this.pad,
    );
  }

  get label() {
    return this.text.text;
  }
}
