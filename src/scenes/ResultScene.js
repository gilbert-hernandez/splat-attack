import Phaser from 'phaser';
import { bindMuteKey } from '../audio/muteKey.js';
import { getSfx } from '../audio/Sfx.js';
import { DEBUG, FLOW } from '../config/index.js';
import { storeRun } from '../match/bests.js';
import { resultModel } from '../match/result.js';
import { onLayout, placeText } from '../layout/manager.js';
import Button from '../ui/Button.js';
import { addPlate, sizePlate } from '../ui/plate.js';
import { quitRun } from '../run/run.js';
import { addSceneLabel } from './sceneLabel.js';

// How the match went, and the run so far. After a Ladder win the run goes on: the result breaks down
// that match and names the next rival. When a run ends (a Ladder loss or draw, an Endless top-out) it
// breaks down the whole run and shows the personal best. The words and numbers come from
// resultModel; this scene only lays them out.
export default class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  /**
   * @param {{run: import('../run/run.js').Run, entry: import('../run/run.js').RunMatch,
   *   saved: {best: {score: number} | null, isNew: boolean} | null,
   *   stats: import('../match/stats.js').Stats}} data
   */
  init(data) {
    this.result = data;
    this.run = data.run;
    this.stats = data.stats;
    this.mode = data.run.mode;
    this.ready = false;
    this.left = false;
  }

  /** @param {string} format 'long' or 'short' rival names */
  model(format) {
    return resultModel(this.result, format);
  }

  create() {
    const text = (size, value = '', origin = 0.5) =>
      this.add.text(0, 0, value, { fontFamily: FLOW.fontFamily, fontSize: `${size}px` }).setOrigin(origin, 0.5);
    const placeholders = this.registry.get('placeholders') ?? [];
    const panel = addPlate(this, 'ui_result_panel');
    const first = this.model('long');
    this.headingText = text(36, first.heading);
    this.modeText = text(18);
    this.scoreText = text(28, `${first.total.label} ${first.total.value}`);
    this.noteText = text(18);
    const rows = (list) => list.map(({ label, value }) => ({ label: text(16, label, 0), value: text(16, value, 1) }));
    this.breakdownRows = rows(first.breakdown);
    this.statRows = rows(first.stats);
    /** Every row's text, label then value, for tests. */
    this.rowTexts = [...this.breakdownRows, ...this.statRows].flatMap(({ label, value }) => [label, value]);
    // A finger still tapping from the match mustn't leave the result; a mouse click is deliberate.
    const options = { accept: (pointer) => this.ready || !pointer.wasTouch };
    const main = first.action === 'next' ? FLOW.result.nextRival : FLOW.result.playAgain;
    this.againButton = new Button(this, main, () => this.playAgain(), options);
    this.titleButton = new Button(this, FLOW.result.title, () => this.toTitle(), options);
    onLayout(this, ({ result }) => {
      sizePlate(panel, result.panel.key, result.panel.width, result.panel.height);
      panel.setPosition(result.panel.x, result.panel.y).clearTint();
      if (placeholders.includes(result.panel.key)) panel.setTint(FLOW.panelTint);
      const model = this.model(result.mode.format ?? 'long');
      placeText(this.headingText, result.heading);
      placeText(this.modeText.setText(model.subheading), result.mode);
      placeText(this.scoreText, result.score);
      const note = model.best ? `${model.best.label} ${model.best.value}` : (model.next ?? '');
      placeText(this.noteText.setText(note), result.note);
      if (model.best && this.result.saved?.isNew) this.noteText.setColor(FLOW.newBestColor);
      const { breakdown, stats } = result;
      const placeRows = (list, place, from) =>
        list.forEach(({ label, value }, i) => {
          const y = from + i * place.spacing;
          placeText(label, { x: place.labelX, y, size: place.size });
          placeText(value, { x: place.valueX, y, size: place.size });
        });
      placeRows(this.breakdownRows, breakdown, breakdown.y);
      const statsY = stats.follow
        ? breakdown.y + this.breakdownRows.length * breakdown.spacing + breakdown.spacing / 2
        : stats.y;
      placeRows(this.statRows, stats, statsY);
      this.againButton.place(result.again);
      this.titleButton.place(result.title);
    });
    addSceneLabel(this);
    bindMuteKey(this);
    if (this.result.saved?.isNew) getSfx(this).play('new-best');

    this.time.delayedCall(FLOW.resultInputDelayMs, () => {
      this.ready = true;
    });
    const onPress = (act) => (event) => {
      if (this.ready && !event.repeat) act();
    };
    const { keyboard } = this.input;
    keyboard.on(
      'keydown-ENTER',
      onPress(() => this.playAgain()),
    );
    keyboard.on(
      'keydown-SPACE',
      onPress(() => this.playAgain()),
    );
    keyboard.on(
      'keydown-ESC',
      onPress(() => this.toTitle()),
    );
    // Dev builds: J saves the last run record, for `npm run verify`.
    if (DEBUG.enabled) keyboard.on('keydown-J', () => this.downloadRecord());
  }

  /** Saves the last run record as a JSON file (dev builds only). */
  downloadRecord() {
    const record = this.registry.get('lastRun');
    if (!record) return;
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `splat-attack-run-${record.seed}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  /** The run's next match after a Ladder win; a new run once the run is over. Ladder goes through the ladder screen. */
  playAgain() {
    const data = this.run.end === null ? { run: this.run } : { mode: this.mode };
    this.leave(this.mode === 'ladder' ? 'Ladder' : 'Match', data);
  }

  /** Back to the title. After a Ladder win, that ends the run there, and it is saved. */
  toTitle() {
    if (this.left) return;
    if (this.run.end === null) {
      quitRun(this.run);
      const { record } = storeRun(this.run, __APP_VERSION__);
      if (DEBUG.enabled) this.registry.set('lastRun', record);
    }
    this.leave('Title');
  }

  leave(key, data = undefined) {
    if (this.left) return;
    this.left = true;
    // Back to the title is the back sound; anything else goes forward.
    getSfx(this).play(key === 'Title' ? 'ui-back' : 'ui-click');
    this.scene.start(key, data);
  }
}
