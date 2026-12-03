import Phaser from 'phaser';
import { bindMuteKey } from '../audio/muteKey.js';
import { getSfx } from '../audio/Sfx.js';
import { FLOW } from '../config/index.js';
import { onLayout, placeText } from '../layout/manager.js';
import { loadBest } from '../match/bests.js';
import { formatScore } from '../match/stats.js';
import Button from '../ui/Button.js';
import { addSceneLabel } from './sceneLabel.js';

export default class ModeSelectScene extends Phaser.Scene {
  constructor() {
    super('ModeSelect');
  }

  create() {
    const heading = this.add
      .text(0, 0, 'CHOOSE A MODE', { fontFamily: FLOW.fontFamily, fontSize: '36px' })
      .setOrigin(0.5);
    // Each choice starts a new run: Ladder at lap 1 against the first rival, through the ladder screen.
    const pick = (mode) => () => this.leave('ui-click', mode === 'ladder' ? 'Ladder' : 'Match', { mode });
    this.ladderButton = new Button(this, FLOW.modes.ladder, pick('ladder'));
    this.endlessButton = new Button(this, FLOW.modes.endless, pick('endless'));
    this.backButton = new Button(this, 'BACK', () => this.leave('ui-back', 'Title'));
    // Each mode's best under the current rules version, read each time the screen opens.
    const style = { fontFamily: FLOW.fontFamily, fontSize: '16px', color: FLOW.mutedColor };
    const bestText = (mode) => {
      const best = loadBest(mode);
      const text = best ? FLOW.modeBest.best.replace('{score}', formatScore(best.score)) : FLOW.modeBest.none;
      return this.add.text(0, 0, text, style).setOrigin(0.5);
    };
    this.ladderBest = bestText('ladder');
    this.endlessBest = bestText('endless');
    onLayout(this, ({ modeSelect }) => {
      placeText(heading, modeSelect.heading);
      this.ladderButton.place(modeSelect.ladder);
      placeText(this.ladderBest, modeSelect.ladderBest);
      this.endlessButton.place(modeSelect.endless);
      placeText(this.endlessBest, modeSelect.endlessBest);
      this.backButton.place(modeSelect.back);
    });
    addSceneLabel(this);
    this.left = false;
    bindMuteKey(this);
    this.input.keyboard.on('keydown-ESC', () => this.leave('ui-back', 'Title'));
  }

  /**
   * Plays the button's sound and opens a scene, once.
   * @param {'ui-click' | 'ui-back'} sound
   * @param {string} key
   * @param {object} [data]
   */
  leave(sound, key, data = undefined) {
    if (this.left) return;
    this.left = true;
    getSfx(this).play(sound);
    this.scene.start(key, data);
  }
}
