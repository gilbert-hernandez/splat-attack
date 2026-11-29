import Phaser from 'phaser';
import { DEBUG, FLOW } from '../config/index.js';
import { storeRun } from '../match/bests.js';
import { rivalLabel } from '../match/ladder.js';
import { formatTime } from '../match/stats.js';
import { onLayout, placeText } from '../layout/manager.js';
import Button from '../ui/Button.js';
import { quitRun } from '../run/run.js';
import { addSceneLabel } from './sceneLabel.js';

// How the match went, and the run so far. After a Ladder win the run goes on; when a run ends (a
// Ladder loss or draw, an Endless top-out) the result shows the run's score and the personal best.
// SA-13 restyles this screen.
export default class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  /**
   * @param {{run: import('../run/run.js').Run, entry: import('../run/run.js').RunMatch,
   *   saved: {best: {score: number} | null, isNew: boolean} | null,
   *   stats: import('../match/stats.js').Stats}} data
   */
  init({ run, entry, saved, stats }) {
    this.run = run;
    this.mode = run.mode;
    this.entry = entry;
    this.saved = saved;
    this.stats = stats;
    this.ready = false;
    this.left = false;
  }

  /** The result's lines: heading, mode, score line and stat rows. */
  lines(format) {
    const { run, entry, saved, stats } = this;
    const { level, pairs, longestChain, ticks, gunkSent, outcome } = stats;
    const over = run.end !== null;
    const best = saved?.isNew ? 'NEW BEST' : `BEST ${saved?.best?.score ?? '-'}`;
    const play = [`LEVEL ${level} · PAIRS ${pairs}`, `LONGEST CHAIN ${longestChain} · TIME ${formatTime(ticks)}`];
    if (this.mode !== 'ladder') {
      return { heading: 'RESULT', mode: FLOW.modes.endless, score: `SCORE ${run.score}`, rows: [...play, best] };
    }
    const mode = `${FLOW.modes.ladder} · ${rivalLabel(entry.rival ?? 1, format, entry.lap)}`;
    const match = `MATCH ${entry.points} · GUNK ${entry.gunkPoints}`;
    const rows = over
      ? [match, best, ...play, `GUNK SENT ${gunkSent}`]
      : [match, `SPEED ${entry.bonus.speed} · CLEAN ${entry.bonus.clean}`, ...play, `GUNK SENT ${gunkSent}`];
    return {
      heading: outcome ? FLOW.outcomes[outcome] : 'RESULT',
      mode,
      score: over ? `RUN OVER ${run.score}` : `RUN ${run.score}`,
      rows,
    };
  }

  create() {
    const text = (size, value) =>
      this.add.text(0, 0, value, { fontFamily: FLOW.fontFamily, fontSize: `${size}px` }).setOrigin(0.5);
    const placeholders = this.registry.get('placeholders') ?? [];
    const panel = this.add.image(0, 0, 'ui_result_panel');
    const first = this.lines('long');
    const heading = text(36, first.heading);
    const mode = text(18, first.mode);
    this.scoreText = text(28, first.score);
    this.statTexts = first.rows.map((row) => text(16, row));
    // A finger still tapping from the match mustn't leave the result; a mouse click is deliberate.
    const options = { accept: (pointer) => this.ready || !pointer.wasTouch };
    this.againButton = new Button(this, 'PLAY AGAIN', () => this.playAgain(), options);
    this.titleButton = new Button(this, 'TITLE', () => this.toTitle(), options);
    onLayout(this, ({ result }) => {
      panel.setTexture(result.panel.key).setPosition(result.panel.x, result.panel.y).clearTint();
      if (placeholders.includes(result.panel.key)) panel.setTint(FLOW.panelTint);
      placeText(heading, result.heading);
      placeText(mode.setText(this.lines(result.mode.format ?? 'long').mode), result.mode);
      placeText(this.scoreText, result.score);
      const { x, y, spacing, size } = result.stats;
      this.statTexts.forEach((row, i) => placeText(row, { x, y: y + i * spacing, size }));
      this.againButton.place(result.again);
      this.titleButton.place(result.title);
    });
    addSceneLabel(this);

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

  /** The run's next match after a Ladder win; a new run once the run is over. */
  playAgain() {
    this.leave('Match', this.run.end === null ? { run: this.run } : { mode: this.mode });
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
    this.scene.start(key, data);
  }
}
