import Phaser from 'phaser';
import { bindMuteKey } from '../audio/muteKey.js';
import { getSfx } from '../audio/Sfx.js';
import { FLOW } from '../config/index.js';
import { onLayout, placeText } from '../layout/manager.js';
import Button from '../ui/Button.js';
import SoundToggle from '../ui/SoundToggle.js';
import { addSceneLabel } from './sceneLabel.js';

// Launched by Match, which is paused underneath.
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create() {
    this.ready = false;
    this.left = false;
    // Opaque, with the boards hidden underneath too: a paused player can't study them.
    const shade = this.add.rectangle(0, 0, 1, 1, FLOW.pauseBackdrop, FLOW.pauseBackdropAlpha).setOrigin(0);
    const heading = this.add.text(0, 0, 'PAUSED', { fontFamily: FLOW.fontFamily, fontSize: '40px' }).setOrigin(0.5);
    this.resumeButton = new Button(this, 'RESUME', () => this.resume());
    this.quitButton = new Button(this, 'QUIT', () => this.quit());
    this.soundToggle = new SoundToggle(this);
    onLayout(this, ({ screen, pause }) => {
      shade.setSize(screen.width, screen.height);
      placeText(heading, pause.heading);
      this.resumeButton.place(pause.resume);
      this.quitButton.place(pause.quit);
      this.soundToggle.place(pause.sound);
    });
    addSceneLabel(this)?.setY(36);
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.ready) this.resume();
    });
    bindMuteKey(this);
    this.time.delayedCall(FLOW.pauseInputDelayMs, () => {
      this.ready = true;
    });
  }

  resume() {
    if (this.left) return;
    this.left = true;
    getSfx(this).play('ui-click');
    /** @type {any} */ (this.scene.get('Match')).closePause();
    this.scene.stop();
  }

  quit() {
    if (this.left) return;
    this.left = true;
    getSfx(this).play('ui-back');
    // The run ends here; the match in progress adds nothing.
    /** @type {any} */ (this.scene.get('Match')).quit();
    this.scene.stop('UI');
    this.scene.stop('Match');
    this.scene.start('Title');
  }
}
